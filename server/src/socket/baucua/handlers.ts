// server/src/socket/baucua/handlers.ts
// Bầu Cua Socket Handlers - Completely isolated from Lô Tô

import type { Server, Socket } from "socket.io";
import { prisma } from "../../prisma.js";
import {
    BauCuaRoom,
    BauCuaPlayer,
    BauCuaPhase,
    BauCuaFace,
    BauCuaBets,
    BauCuaRoomState,
    BauCuaPlayerView,
    BauCuaRoomView,
    BauCuaChatMessage,
    BauCuaRound,
    BauCuaFinalSettlement,
    BAUCUA_FACES,
    INITIAL_POINTS,
} from "./types.js";
import {
    createBauCuaRoomSchema,
    joinBauCuaRoomSchema,
    setReadySchema,
    placeBetSchema,
    updateLidSchema,
    sendChatSchema,
    addPointsSchema,
    transferHostSchema,
    BAUCUA_RATE_LIMITS,
} from "./validation.js";
import {
    generateRoomCode,
    rollDice,
    createEmptyBets,
    createEmptyTotals,
    calculateTotals,
    generateId,
    auditLog,
    sanitizeChatMessage,
} from "./utils.js";

// In-memory store for Bầu Cua rooms
// Key: roomId, Value: BauCuaRoom
const bauCuaRooms = new Map<string, BauCuaRoom>();

// Map roomCode -> roomId for quick lookup
const roomCodeToId = new Map<string, string>();

// Map socketId -> { userId, roomId }
const socketToPlayer = new Map<string, { userId: string; roomId: string | null }>();

// Rate limiting maps
const lastBetTime = new Map<string, number>(); // userId -> timestamp
const lastChatTime = new Map<string, number>(); // userId -> timestamp
const lastLidUpdate = new Map<string, number>(); // userId -> timestamp

type AuthedSocket = Socket & {
    data: {
        userId: string;
        username: string;
        bcRoomId?: string;
    };
};

/**
 * Build room state for a specific player
 */
function buildRoomState(room: BauCuaRoom, userId: string): BauCuaRoomState {
    const roomView: BauCuaRoomView = {
        id: room.id,
        code: room.code,
        name: room.name,
        gameType: "BAU_CUA",
        hostUserId: room.hostUserId,
        phase: room.phase,
    };

    const players: BauCuaPlayerView[] = Array.from(room.players.values()).map(p => ({
        userId: p.userId,
        username: p.username,
        displayName: p.displayName,
        avatar: p.avatar,
        isReady: p.isReady,
        isHost: p.isHost,
        isConnected: p.isConnected,
        points: p.points,
        roundPoints: p.roundPoints,
    }));

    const myBets = room.bets.get(userId) || createEmptyBets();
    const isHost = room.hostUserId === userId;

    // Build all player bets for visibility
    const allPlayerBets: Array<{
        userId: string;
        username: string;
        displayName: string | null;
        bets: typeof myBets;
    }> = [];
    for (const [pid, pBets] of room.bets) {
        const p = room.players.get(pid);
        if (p) {
            allPlayerBets.push({
                userId: pid,
                username: p.username,
                displayName: p.displayName,
                bets: pBets,
            });
        }
    }

    return {
        room: roomView,
        players,
        myBets,
        totalsByFace: room.totalsByFace,
        allPlayerBets,
        currentRoll: room.currentRoll,
        history: room.history,
        roundNumber: room.roundNumber,
        shakeStartAt: room.shakeStartAt,
        shakeDurationMs: room.shakeDurationMs,
        lidProgress: room.lidProgress,
        lidUpdatedAt: room.lidUpdatedAt,
        bettingEndsAt: room.bettingEndsAt,
        revealAt: room.revealAt,
        chat: room.chat.slice(-50), // Last 50 messages
        isHost,
    };
}

/**
 * Broadcast room state to all players in room
 */
function broadcastRoomState(io: Server, room: BauCuaRoom) {
    for (const [userId, player] of room.players) {
        const state = buildRoomState(room, userId);
        io.to(`bc:user:${userId}`).emit("bc:room_state", state);
    }
}

/**
 * Add system message to room chat
 */
function addSystemMessage(room: BauCuaRoom, content: string): BauCuaChatMessage {
    const msg: BauCuaChatMessage = {
        id: generateId(),
        userId: null,
        username: null,
        displayName: null,
        avatar: null,
        content,
        type: "system",
        createdAt: Date.now(),
    };
    room.chat.push(msg);

    // Keep chat bounded
    if (room.chat.length > 200) {
        room.chat = room.chat.slice(-100);
    }

    return msg;
}

/**
 * Register Bầu Cua socket handlers
 */
export function registerBauCuaHandlers(io: Server) {
    io.on("connection", async (socket: AuthedSocket) => {
        const userId = socket.data.userId;
        const username = socket.data.username;

        if (!userId) return; // Not authenticated

        // Join personal room for targeted broadcasts
        socket.join(`bc:user:${userId}`);
        socketToPlayer.set(socket.id, { userId, roomId: null });

        // Fetch user details
        const user = await prisma.user.findUnique({ where: { id: userId } });
        const displayName = user?.displayName || username;
        const avatar = user?.avatar || null;

        const emitError = (event: string, code: string, message: string) => {
            socket.emit("bc:action_error", { event, code, message });
        };

        // ===== CREATE ROOM =====
        socket.on("bc:create_room", async (payload: unknown) => {
            const parsed = createBauCuaRoomSchema.safeParse(payload);
            if (!parsed.success) {
                return emitError("bc:create_room", "invalid_input", "Dữ liệu không hợp lệ");
            }

            const { roomName, bettingDurationMs, suspenseDelayMs, shakeDurationMs, maxHistoryRounds } = parsed.data;

            // Generate unique code
            let code = generateRoomCode();
            let attempts = 0;
            while (roomCodeToId.has(code) && attempts < 10) {
                code = generateRoomCode();
                attempts++;
            }

            const roomId = generateId();

            // Create player object for host
            const hostPlayer: BauCuaPlayer = {
                userId,
                username,
                displayName,
                avatar,
                isReady: true, // Host is always ready
                isHost: true,
                joinedAt: Date.now(),
                lastSeenAt: Date.now(),
                isConnected: true,
                // Điểm số
                points: INITIAL_POINTS,  // Khởi tạo 0 điểm, host cộng thủ công
                lockedBetsCount: 0,
                roundPoints: 0,
            };

            // Create room
            const room: BauCuaRoom = {
                id: roomId,
                code,
                name: roomName,
                gameType: "BAU_CUA",
                hostUserId: userId,
                phase: BauCuaPhase.WAITING,
                players: new Map([[userId, hostPlayer]]),
                bets: new Map(),
                totalsByFace: createEmptyTotals(),
                currentRoll: null,
                history: [],
                roundNumber: 0,
                shakeStartAt: null,
                shakeDurationMs,
                lidProgress: 0,
                lidUpdatedAt: null,
                bettingEndsAt: null,
                bettingDurationMs,
                suspenseDelayMs,
                revealAt: null,
                chat: [],
                createdAt: Date.now(),
                maxHistoryRounds,
            };

            // Store room
            bauCuaRooms.set(roomId, room);
            roomCodeToId.set(code, roomId);

            // Update socket tracking
            socket.data.bcRoomId = roomId;
            socketToPlayer.set(socket.id, { userId, roomId });
            socket.join(`bc:room:${roomId}`);

            // Add system message
            addSystemMessage(room, `${displayName || username} đã tạo phòng.`);

            // Audit log
            auditLog({
                roomId,
                roomCode: code,
                userId,
                username,
                action: "CREATE_ROOM",
                payload: { roomName },
            });

            // Send state to host
            const state = buildRoomState(room, userId);
            socket.emit("bc:room_state", state);
            socket.emit("bc:room_created", { roomCode: code, roomId });

            console.log(`[BC] Room created: ${code} by ${username}`);
        });

        // ===== JOIN ROOM =====
        socket.on("bc:join_room", async (payload: unknown) => {
            const parsed = joinBauCuaRoomSchema.safeParse(payload);
            if (!parsed.success) {
                return emitError("bc:join_room", "invalid_input", "Mã phòng không hợp lệ");
            }

            const code = parsed.data.roomCode.toUpperCase();
            const roomId = roomCodeToId.get(code);

            if (!roomId) {
                return emitError("bc:join_room", "room_not_found", "Không tìm thấy phòng");
            }

            const room = bauCuaRooms.get(roomId);
            if (!room) {
                return emitError("bc:join_room", "room_not_found", "Phòng không tồn tại");
            }

            // Check if player already in room
            if (room.players.has(userId)) {
                // Reconnect
                const player = room.players.get(userId)!;
                player.isConnected = true;
                player.lastSeenAt = Date.now();

                socket.data.bcRoomId = roomId;
                socketToPlayer.set(socket.id, { userId, roomId });
                socket.join(`bc:room:${roomId}`);

                addSystemMessage(room, `${displayName || username} đã kết nối lại.`);
                broadcastRoomState(io, room);
                return;
            }

            // Check room capacity (max 50 players)
            if (room.players.size >= 50) {
                return emitError("bc:join_room", "room_full", "Phòng đã đầy");
            }

            // Create player
            const newPlayer: BauCuaPlayer = {
                userId,
                username,
                displayName,
                avatar,
                isReady: false,
                isHost: false,
                joinedAt: Date.now(),
                lastSeenAt: Date.now(),
                isConnected: true,
                // Điểm số
                points: INITIAL_POINTS,  // Khởi tạo 0 điểm, host cộng thủ công
                lockedBetsCount: 0,
                roundPoints: 0,
            };

            room.players.set(userId, newPlayer);

            // Update socket tracking
            socket.data.bcRoomId = roomId;
            socketToPlayer.set(socket.id, { userId, roomId });
            socket.join(`bc:room:${roomId}`);

            // System message
            addSystemMessage(room, `${displayName || username} đã tham gia phòng.`);

            // Audit log
            auditLog({
                roomId,
                roomCode: code,
                userId,
                username,
                action: "JOIN_ROOM",
            });

            // Broadcast to all
            broadcastRoomState(io, room);

            console.log(`[BC] ${username} joined room ${code}`);
        });

        // ===== LEAVE ROOM =====
        socket.on("bc:leave_room", async () => {
            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            const player = room.players.get(userId);
            if (!player) return;

            // Remove player from room
            room.players.delete(userId);
            room.bets.delete(userId);
            room.totalsByFace = calculateTotals(room.bets);

            socket.leave(`bc:room:${roomId}`);
            socket.data.bcRoomId = undefined;
            socketToPlayer.set(socket.id, { userId, roomId: null });

            addSystemMessage(room, `${player.displayName || player.username} đã rời phòng.`);

            // Audit log
            auditLog({
                roomId,
                roomCode: room.code,
                userId,
                username,
                action: "LEAVE_ROOM",
            });

            // If host left, assign new host or close room
            if (room.hostUserId === userId) {
                const remaining = Array.from(room.players.values());
                if (remaining.length > 0) {
                    const newHost = remaining[0]!;
                    room.hostUserId = newHost.userId;
                    newHost.isHost = true;
                    newHost.isReady = true;
                    addSystemMessage(room, `${newHost.displayName || newHost.username} giờ là chủ phòng.`);
                } else {
                    // No players left, delete room
                    bauCuaRooms.delete(roomId);
                    roomCodeToId.delete(room.code);
                    console.log(`[BC] Room ${room.code} deleted (empty)`);
                    return;
                }
            }

            broadcastRoomState(io, room);
        });

        // ===== SET READY =====
        socket.on("bc:set_ready", async (payload: unknown) => {
            const parsed = setReadySchema.safeParse(payload);
            if (!parsed.success) return;

            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            const player = room.players.get(userId);
            if (!player) return;

            // Host is always ready
            if (player.isHost) return;

            player.isReady = parsed.data.ready;
            player.lastSeenAt = Date.now();

            const status = parsed.data.ready ? "sẵn sàng" : "chưa sẵn sàng";
            addSystemMessage(room, `${player.displayName || player.username} đã ${status}.`);

            broadcastRoomState(io, room);
        });

        // ===== PLACE BET =====
        socket.on("bc:place_bet", async (payload: unknown) => {
            const parsed = placeBetSchema.safeParse(payload);
            if (!parsed.success) {
                return emitError("bc:place_bet", "invalid_input", "Dữ liệu cược không hợp lệ");
            }

            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            // Check phase
            if (room.phase !== BauCuaPhase.BETTING_OPEN) {
                return emitError("bc:place_bet", "betting_closed", "Không thể đặt cược lúc này");
            }

            // Rate limit
            const now = Date.now();
            const lastBet = lastBetTime.get(userId) || 0;
            if (now - lastBet < BAUCUA_RATE_LIMITS.BET_COOLDOWN_MS) {
                return; // Silently ignore too-fast bets
            }
            lastBetTime.set(userId, now);

            const { face, amount } = parsed.data;

            // Get player to check points
            const player = room.players.get(userId);
            if (!player) {
                return emitError("bc:place_bet", "not_in_room", "Bạn không ở trong phòng");
            }

            // Get or create player's bets
            let playerBets = room.bets.get(userId);
            if (!playerBets) {
                playerBets = createEmptyBets();
                room.bets.set(userId, playerBets);
            }

            // Calculate total bets already placed
            const totalBetsPlaced = Object.values(playerBets).reduce((sum, val) => sum + val, 0);

            // Check if player has enough points to bet (only for positive amounts)
            if (amount > 0 && totalBetsPlaced + amount > player.points) {
                return emitError("bc:place_bet", "not_enough_points", "Bạn không đủ điểm để đặt cược thêm");
            }

            // For negative amounts (removing bets), check if there's enough to remove
            if (amount < 0) {
                const currentBetOnFace = playerBets[face as BauCuaFace] || 0;
                if (currentBetOnFace + amount < 0) {
                    // Can't remove more than what's bet
                    return emitError("bc:place_bet", "invalid_remove", "Không thể giảm cược nhiều hơn số đã đặt");
                }
            }

            // Add to bet (accumulate, don't replace)
            playerBets[face as BauCuaFace] += amount;

            // Recalculate totals
            room.totalsByFace = calculateTotals(room.bets);

            // Broadcast bet event
            io.to(`bc:room:${roomId}`).emit("bc:bet_placed", {
                face,
                amount,
                playerName: player.displayName || player.username || "Unknown",
                userId,
                totalsByFace: room.totalsByFace,
                // Send the bettor's full bets for live tracking
                playerBets: playerBets,
            });

            // Broadcast updated state
            broadcastRoomState(io, room);
        });

        // ===== HOST: START GAME =====
        socket.on("bc:start_game", async () => {
            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            // Verify host
            if (room.hostUserId !== userId) {
                return emitError("bc:start_game", "not_host", "Chỉ chủ phòng mới có thể bắt đầu");
            }

            // Check phase
            if (room.phase !== BauCuaPhase.WAITING && room.phase !== BauCuaPhase.ROUND_END) {
                return emitError("bc:start_game", "invalid_phase", "Không thể bắt đầu lúc này");
            }

            // Check if at least 1 player ready (besides host)
            const readyPlayers = Array.from(room.players.values()).filter(p => p.isReady);
            if (readyPlayers.length < 1) {
                return emitError("bc:start_game", "not_enough_players", "Cần ít nhất 1 người chơi sẵn sàng");
            }

            // Start betting phase
            room.phase = BauCuaPhase.BETTING_OPEN;
            room.roundNumber++;
            room.bettingEndsAt = Date.now() + room.bettingDurationMs;
            room.bets.clear();
            room.totalsByFace = createEmptyTotals();
            room.currentRoll = null;
            room.lidProgress = 0;
            room.lidUpdatedAt = null;
            room.shakeStartAt = null;
            room.revealAt = null;

            // Reset round stats cho mỗi người chơi
            for (const [, player] of room.players) {
                player.lockedBetsCount = 0;
                player.roundPoints = 0;
            }

            addSystemMessage(room, `Ván ${room.roundNumber} bắt đầu! Đặt cược đi!`);

            // Audit log
            auditLog({
                roomId,
                roomCode: room.code,
                userId,
                username,
                action: "START_GAME",
                payload: { roundNumber: room.roundNumber },
            });

            // Broadcast phase change
            io.to(`bc:room:${roomId}`).emit("bc:phase_change", {
                phase: room.phase,
                bettingEndsAt: room.bettingEndsAt,
                roundNumber: room.roundNumber,
            });

            broadcastRoomState(io, room);

            // Auto lock bets when time is up
            setTimeout(() => {
                if (room.phase === BauCuaPhase.BETTING_OPEN && bauCuaRooms.has(roomId)) {
                    lockBets(io, room, userId, username);
                }
            }, room.bettingDurationMs);

            console.log(`[BC] Game started in room ${room.code}, round ${room.roundNumber}`);
        });

        // ===== HOST: LOCK BETS =====
        socket.on("bc:lock_bets", async () => {
            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            if (room.hostUserId !== userId) {
                return emitError("bc:lock_bets", "not_host", "Chỉ chủ phòng mới có thể khóa cược");
            }

            if (room.phase !== BauCuaPhase.BETTING_OPEN) {
                return emitError("bc:lock_bets", "invalid_phase", "Cược đã bị khóa hoặc chưa mở");
            }

            lockBets(io, room, userId, username);
        });

        // ===== HOST: SHAKE =====
        socket.on("bc:shake", async () => {
            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            if (room.hostUserId !== userId) {
                return emitError("bc:shake", "not_host", "Chỉ chủ phòng mới có thể xóc");
            }

            if (room.phase !== BauCuaPhase.BETTING_LOCKED) {
                return emitError("bc:shake", "invalid_phase", "Phải khóa cược trước khi xóc");
            }

            // Start shaking
            room.phase = BauCuaPhase.SHAKING;
            room.shakeStartAt = Date.now();
            room.currentRoll = rollDice(); // Pre-calculate result

            // Audit log
            auditLog({
                roomId,
                roomCode: room.code,
                userId,
                username,
                action: "SHAKE",
                payload: { result: room.currentRoll },
            });

            addSystemMessage(room, "Đang xóc...");

            // Broadcast shake start
            io.to(`bc:room:${roomId}`).emit("bc:shake_start", {
                shakeStartAt: room.shakeStartAt,
                shakeDurationMs: room.shakeDurationMs,
            });

            broadcastRoomState(io, room);

            // After shake duration, move to suspense
            setTimeout(() => {
                if (room.phase === BauCuaPhase.SHAKING && bauCuaRooms.has(roomId)) {
                    room.phase = BauCuaPhase.SUSPENSE;
                    addSystemMessage(room, "Chuẩn bị mở...");

                    io.to(`bc:room:${roomId}`).emit("bc:phase_change", {
                        phase: room.phase,
                    });

                    broadcastRoomState(io, room);
                }
            }, room.shakeDurationMs);

            console.log(`[BC] Shaking in room ${room.code}, result: ${room.currentRoll.join(", ")}`);
        });

        // ===== HOST: UPDATE LID PROGRESS =====
        socket.on("bc:update_lid", async (payload: unknown) => {
            const parsed = updateLidSchema.safeParse(payload);
            if (!parsed.success) return;

            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            if (room.hostUserId !== userId) return;

            // Rate limit lid updates
            const now = Date.now();
            const lastUpdate = lastLidUpdate.get(userId) || 0;
            if (now - lastUpdate < BAUCUA_RATE_LIMITS.LID_UPDATE_COOLDOWN_MS) {
                return;
            }
            lastLidUpdate.set(userId, now);

            // Allow lid updates during SUSPENSE or SHAKING phase
            if (room.phase !== BauCuaPhase.SUSPENSE && room.phase !== BauCuaPhase.SHAKING) {
                return;
            }

            room.lidProgress = parsed.data.progress;
            room.lidUpdatedAt = now;

            // Broadcast lid progress to ALL clients in room
            io.to(`bc:room:${roomId}`).emit("bc:lid_progress", {
                progress: room.lidProgress,
                updatedAt: room.lidUpdatedAt,
            });

            console.log(`[BC] Lid progress: ${room.lidProgress} in room ${room.code}`);

            // Suspense peak at 85%
            if (room.lidProgress >= 0.85 && room.lidProgress < 0.9) {
                io.to(`bc:room:${roomId}`).emit("bc:suspense_peak", {});
            }

            // Auto reveal when fully open (>= 0.95 to account for float precision)
            if (room.lidProgress >= 0.95) {
                console.log(`[BC] Triggering reveal for room ${room.code}`);
                performReveal(io, room, userId, username);
            }
        });

        // ===== HOST: MANUAL REVEAL =====
        socket.on("bc:do_reveal", async () => {
            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            if (room.hostUserId !== userId) {
                return emitError("bc:do_reveal", "not_host", "Chỉ chủ phòng mới có thể mở bát");
            }

            // Only allow reveal during SUSPENSE phase when lid is mostly open
            if (room.phase !== BauCuaPhase.SUSPENSE) {
                return emitError("bc:do_reveal", "invalid_phase", "Chưa ở giai đoạn mở bát");
            }

            if (room.lidProgress < 0.85) {
                return emitError("bc:do_reveal", "lid_not_open", "Cần mở nắp hơn 85% để mở bát");
            }

            console.log(`[BC] Manual reveal triggered by host in room ${room.code}`);
            performReveal(io, room, userId, username);
        });

        // ===== HOST: NEW ROUND =====
        socket.on("bc:new_round", async () => {
            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            if (room.hostUserId !== userId) {
                return emitError("bc:new_round", "not_host", "Chỉ chủ phòng mới có thể bắt đầu ván mới");
            }

            if (room.phase !== BauCuaPhase.REVEAL && room.phase !== BauCuaPhase.ROUND_END) {
                return emitError("bc:new_round", "invalid_phase", "Chưa thể bắt đầu ván mới");
            }

            // Reset for new round
            room.phase = BauCuaPhase.WAITING;
            room.bets.clear();
            room.totalsByFace = createEmptyTotals();
            room.currentRoll = null;
            room.lidProgress = 0;
            room.lidUpdatedAt = null;
            room.shakeStartAt = null;
            room.bettingEndsAt = null;
            room.revealAt = null;

            // Reset ready status for non-hosts
            for (const [id, player] of room.players) {
                if (!player.isHost) {
                    player.isReady = false;
                }
            }

            // Audit log
            auditLog({
                roomId,
                roomCode: room.code,
                userId,
                username,
                action: "NEW_ROUND",
            });

            addSystemMessage(room, "Chờ người chơi sẵn sàng cho ván mới...");

            io.to(`bc:room:${roomId}`).emit("bc:phase_change", {
                phase: room.phase,
            });

            broadcastRoomState(io, room);
        });

        // ===== HOST: CANCEL ROOM =====
        socket.on("bc:cancel_room", async () => {
            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            if (room.hostUserId !== userId) {
                return emitError("bc:cancel_room", "not_host", "Chỉ chủ phòng mới có thể hủy phòng");
            }

            // Audit log
            auditLog({
                roomId,
                roomCode: room.code,
                userId,
                username,
                action: "CANCEL_ROOM",
            });

            // Notify all players
            io.to(`bc:room:${roomId}`).emit("bc:room_cancelled", {
                message: "Chủ phòng đã hủy phòng.",
            });

            // Clean up
            for (const [playerId] of room.players) {
                const sockets = await io.in(`bc:user:${playerId}`).fetchSockets();
                for (const s of sockets) {
                    (s as any).data.bcRoomId = undefined;
                    s.leave(`bc:room:${roomId}`);
                }
            }

            bauCuaRooms.delete(roomId);
            roomCodeToId.delete(room.code);

            console.log(`[BC] Room ${room.code} cancelled by host`);
        });

        // ===== HOST: END ROOM (Kết thúc phòng với bảng tổng kết) =====
        socket.on("bc:end_room", async () => {
            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            if (room.hostUserId !== userId) {
                return emitError("bc:end_room", "not_host", "Chỉ chủ phòng mới có thể kết thúc phòng");
            }

            // Tính tổng kết điểm cho tất cả người chơi
            const settlements: BauCuaFinalSettlement[] = Array.from(room.players.values())
                .filter(p => !p.isHost) // Không tính host
                .map(p => ({
                    playerId: p.userId,
                    username: p.username,
                    displayName: p.displayName,
                    avatar: p.avatar,
                    totalPoints: p.points, // Tổng điểm hiện tại của người chơi
                }));

            // Audit log
            auditLog({
                roomId,
                roomCode: room.code,
                userId,
                username,
                action: "END_ROOM",
                payload: {
                    settlements,
                    totalRounds: room.roundNumber,
                },
            });

            // Gửi bảng tổng kết cho tất cả người chơi
            io.to(`bc:room:${roomId}`).emit("bc:room_ended", {
                message: "Phòng đã kết thúc!",
                settlements,
                hostId: room.hostUserId,
                totalRounds: room.roundNumber,
            });

            // Reset điểm tất cả người chơi về 0 sau khi tổng kết
            room.players.forEach((player) => {
                player.points = 0;
                player.roundPoints = 0;
            });

            addSystemMessage(room, `🏁 Tổng kết hoàn tất! Admin sẽ thanh toán điểm còn lại (1 điểm = 1,000đ). Tất cả điểm đã reset về 0.`);

            // Broadcast room state với điểm đã reset
            broadcastRoomState(io, room);

            // Log settlements
            console.log(`[BC] Room ${room.code} ended. Settlements:`);
            for (const s of settlements) {
                const action = s.totalPoints > 0
                    ? `Admin must return ${s.totalPoints} points (${s.totalPoints * 1000} VND)`
                    : `No payment (points: 0)`;
                console.log(`  - ${s.username}: ${action}`);
            }

            // Clean up room
            for (const [playerId] of room.players) {
                const sockets = await io.in(`bc:user:${playerId}`).fetchSockets();
                for (const s of sockets) {
                    (s as any).data.bcRoomId = undefined;
                    s.leave(`bc:room:${roomId}`);
                }
            }

            bauCuaRooms.delete(roomId);
            roomCodeToId.delete(room.code);

            console.log(`[BC] Room ${room.code} ended by host`);
        });

        // ===== SEND CHAT =====
        socket.on("bc:send_chat", async (payload: unknown) => {
            const parsed = sendChatSchema.safeParse(payload);
            if (!parsed.success) return;

            const roomId = socket.data.bcRoomId;
            if (!roomId) return;

            const room = bauCuaRooms.get(roomId);
            if (!room) return;

            // Rate limit
            const now = Date.now();
            const lastChat = lastChatTime.get(userId) || 0;
            if (now - lastChat < BAUCUA_RATE_LIMITS.CHAT_COOLDOWN_MS) {
                return emitError("bc:send_chat", "rate_limited", "Gửi tin nhắn quá nhanh");
            }
            lastChatTime.set(userId, now);

            const player = room.players.get(userId);
            if (!player) return;

            const content = sanitizeChatMessage(parsed.data.message);

            const msg: BauCuaChatMessage = {
                id: generateId(),
                userId,
                username: player.username,
                displayName: player.displayName,
                avatar: player.avatar,
                content,
                type: "text",
                createdAt: now,
            };

            room.chat.push(msg);

            // Keep chat bounded
            if (room.chat.length > 200) {
                room.chat = room.chat.slice(-100);
            }

            io.to(`bc:room:${roomId}`).emit("bc:chat_message", msg);
        });

        // ===== ADD POINTS (HOST ONLY) =====
        socket.on("bc:add_points", async (payload: unknown) => {
            const parsed = addPointsSchema.safeParse(payload);
            if (!parsed.success) {
                return emitError("bc:add_points", "invalid_input", "Dữ liệu không hợp lệ");
            }

            const roomId = socket.data.bcRoomId;
            if (!roomId) {
                return emitError("bc:add_points", "not_in_room", "Bạn không ở trong phòng");
            }

            const room = bauCuaRooms.get(roomId);
            if (!room) {
                return emitError("bc:add_points", "room_not_found", "Không tìm thấy phòng");
            }

            // Check if caller is host
            if (room.hostUserId !== userId) {
                return emitError("bc:add_points", "not_host", "Chỉ chủ phòng mới có thể cộng điểm");
            }

            const { targetUserId, amount } = parsed.data;

            // Get target player
            const targetPlayer = room.players.get(targetUserId);
            if (!targetPlayer) {
                return emitError("bc:add_points", "player_not_found", "Không tìm thấy người chơi");
            }

            // Add points
            targetPlayer.points += amount;

            // Audit log cho thao tác cộng điểm
            auditLog({
                roomId,
                roomCode: room.code,
                userId, // Host
                username, // Host
                action: "ADD_POINTS",
                payload: {
                    targetUserId,
                    targetUsername: targetPlayer.username,
                    amount,
                    newBalance: targetPlayer.points,
                },
            });

            // System message
            addSystemMessage(room, `🎁 Host đã cộng ${amount} điểm cho ${targetPlayer.displayName || targetPlayer.username}. Số dư hiện tại: ${targetPlayer.points} điểm.`);

            // Broadcast updated room state
            broadcastRoomState(io, room);

            console.log(`[BC] Host ${username} added ${amount} points to ${targetPlayer.username}. New balance: ${targetPlayer.points}`);
        });

        // ===== HOST: TRANSFER HOST =====
        socket.on("bc:transfer_host", async (payload: unknown) => {
            const parsed = transferHostSchema.safeParse(payload);
            if (!parsed.success) {
                return emitError("bc:transfer_host", "invalid_input", "Dữ liệu không hợp lệ");
            }

            const roomId = socket.data.bcRoomId;
            if (!roomId) {
                return emitError("bc:transfer_host", "not_in_room", "Bạn không ở trong phòng");
            }

            const room = bauCuaRooms.get(roomId);
            if (!room) {
                return emitError("bc:transfer_host", "room_not_found", "Không tìm thấy phòng");
            }

            // Check if caller is current host
            if (room.hostUserId !== userId) {
                return emitError("bc:transfer_host", "forbidden", "Chỉ chủ phòng hiện tại mới có thể chuyển quyền host");
            }

            const { newHostUserId } = parsed.data;

            // Check if trying to transfer to self
            if (newHostUserId === userId) {
                return emitError("bc:transfer_host", "invalid_target", "Không thể chuyển quyền host cho chính mình");
            }

            // Check if new host is in the room
            const newHostPlayer = room.players.get(newHostUserId);
            if (!newHostPlayer) {
                return emitError("bc:transfer_host", "player_not_found", "Người chơi không có trong phòng");
            }

            // Get current host player
            const currentHostPlayer = room.players.get(userId);
            if (!currentHostPlayer) {
                return emitError("bc:transfer_host", "invalid_state", "Trạng thái phòng không hợp lệ");
            }

            // Atomic update: transfer host role
            const oldHostId = userId;
            const oldHostUsername = username;

            // Update room hostUserId
            room.hostUserId = newHostUserId;

            // Update player roles
            currentHostPlayer.isHost = false;
            currentHostPlayer.isReady = false; // Old host needs to ready again
            newHostPlayer.isHost = true;
            newHostPlayer.isReady = true; // New host is auto-ready

            // Audit log
            auditLog({
                roomId,
                roomCode: room.code,
                userId: oldHostId,
                username: oldHostUsername,
                action: "TRANSFER_HOST",
                payload: {
                    oldHostId,
                    oldHostUsername,
                    newHostId: newHostUserId,
                    newHostUsername: newHostPlayer.username,
                },
            });

            // System message
            addSystemMessage(
                room,
                `👑 ${newHostPlayer.displayName || newHostPlayer.username} đã trở thành chủ phòng mới!`
            );

            // Emit host_transferred event to all clients in the room
            io.to(`bc:room:${roomId}`).emit("bc:host_transferred", {
                oldHostId,
                newHostId: newHostUserId,
                newHostUsername: newHostPlayer.username,
                newHostDisplayName: newHostPlayer.displayName,
            });

            // Broadcast updated room state
            broadcastRoomState(io, room);

            console.log(
                `[BC] Host transferred in room ${room.code}: ${oldHostUsername} -> ${newHostPlayer.username}`
            );
        });

        // ===== DISCONNECT =====
        socket.on("disconnect", () => {
            const data = socketToPlayer.get(socket.id);
            if (!data) return;

            socketToPlayer.delete(socket.id);

            if (data.roomId) {
                const room = bauCuaRooms.get(data.roomId);
                if (room) {
                    const player = room.players.get(data.userId);
                    if (player) {
                        player.isConnected = false;
                        player.lastSeenAt = Date.now();
                        addSystemMessage(room, `${player.displayName || player.username} mất kết nối.`);
                        broadcastRoomState(io, room);
                    }
                }
            }
        });

        // ===== REJOIN ON RECONNECT =====
        socket.on("bc:rejoin", async (payload: { roomCode?: string }) => {
            if (!payload.roomCode) return;

            const roomId = roomCodeToId.get(payload.roomCode.toUpperCase());
            if (!roomId) {
                return emitError("bc:rejoin", "room_not_found", "Phòng không tồn tại");
            }

            const room = bauCuaRooms.get(roomId);
            if (!room) {
                return emitError("bc:rejoin", "room_not_found", "Phòng không tồn tại");
            }

            const player = room.players.get(userId);
            if (!player) {
                return emitError("bc:rejoin", "not_in_room", "Bạn không ở trong phòng này");
            }

            // Reconnect
            player.isConnected = true;
            player.lastSeenAt = Date.now();

            socket.data.bcRoomId = roomId;
            socketToPlayer.set(socket.id, { userId, roomId });
            socket.join(`bc:room:${roomId}`);

            addSystemMessage(room, `${player.displayName || player.username} đã kết nối lại.`);
            broadcastRoomState(io, room);
        });

        // ===== GET ROOM BY CODE (for quick join) =====
        socket.on("bc:get_room_info", async (payload: { roomCode: string }) => {
            if (!payload.roomCode) return;

            const roomId = roomCodeToId.get(payload.roomCode.toUpperCase());
            if (!roomId) {
                return socket.emit("bc:room_info", { found: false });
            }

            const room = bauCuaRooms.get(roomId);
            if (!room) {
                return socket.emit("bc:room_info", { found: false });
            }

            socket.emit("bc:room_info", {
                found: true,
                gameType: "BAU_CUA",
                roomCode: room.code,
                roomName: room.name,
                playerCount: room.players.size,
                phase: room.phase,
            });
        });
    });

    console.log("[BC] Bầu Cua handlers registered");
}

/**
 * Lock bets helper
 * Trừ tổng điểm đã đặt cược cho mỗi người chơi
 */
function lockBets(io: Server, room: BauCuaRoom, hostUserId: string, hostUsername: string) {
    room.phase = BauCuaPhase.BETTING_LOCKED;
    room.bettingEndsAt = null;

    // Tính và trừ điểm cho từng người chơi theo TỔNG điểm đã đặt
    for (const [playerId, playerBets] of room.bets) {
        const player = room.players.get(playerId);
        if (!player) continue;

        // Tính tổng điểm đã đặt trên tất cả các ô
        const totalBetAmount = BAUCUA_FACES.reduce((sum, face) => sum + playerBets[face], 0);

        // Lưu tổng cược để tính sau
        player.lockedBetsCount = totalBetAmount;

        // Trừ tổng điểm đã đặt
        player.points -= totalBetAmount;

        // Reset roundPoints cho ván mới (sẽ được tính khi reveal)
        player.roundPoints = -totalBetAmount;

        console.log(`[BC] Player ${player.username}: bet total ${totalBetAmount} points, points now: ${player.points}`);
    }

    // Những người không cược
    for (const [playerId, player] of room.players) {
        if (!room.bets.has(playerId)) {
            player.lockedBetsCount = 0;
            player.roundPoints = 0;
        }
    }

    addSystemMessage(room, "Đã khóa cược!");

    auditLog({
        roomId: room.id,
        roomCode: room.code,
        userId: hostUserId,
        username: hostUsername,
        action: "LOCK_BETS",
        payload: {
            totalsByFace: room.totalsByFace,
            playerBetCounts: Array.from(room.players.values()).map(p => ({
                userId: p.userId,
                username: p.username,
                totalBet: p.lockedBetsCount,
                points: p.points,
            })),
        },
    });

    io.to(`bc:room:${room.id}`).emit("bc:phase_change", {
        phase: room.phase,
    });

    broadcastRoomState(io, room);

    console.log(`[BC] Bets locked in room ${room.code}`);
}

/**
 * Perform reveal helper
 * Luật trả thưởng: mặt xuất hiện k lần (k>0) → hoàn gốc + thưởng k lần = bet × (1+k)
 * Mặt không xuất hiện → mất cược (đã trừ khi lock)
 * Lãi ròng ván = -totalBet + Σ (bet × (1+k)) cho mỗi ô trúng
 */
function performReveal(io: Server, room: BauCuaRoom, hostUserId: string, hostUsername: string) {
    room.phase = BauCuaPhase.REVEAL;
    room.revealAt = Date.now();
    room.lidProgress = 1;
    room.lidUpdatedAt = Date.now();

    const result = room.currentRoll!;

    // Đếm số lần xuất hiện của mỗi mặt trong kết quả
    const diceCount: Record<BauCuaFace, number> = {
        BAU: 0, CUA: 0, TOM: 0, CA: 0, GA: 0, NAI: 0
    };
    for (const face of result) {
        diceCount[face]++;
    }

    // Tính điểm cho từng người chơi
    const playerResults: Array<{
        userId: string;
        username: string;
        displayName: string | null;
        betCount: number;
        hitCount: number;
        roundPoints: number;
    }> = [];

    for (const [playerId, playerBets] of room.bets) {
        const player = room.players.get(playerId);
        if (!player) continue;

        // Luật trả thưởng: mặt xuất hiện k lần (k>0) → hoàn gốc + thưởng k lần
        // Tức là nhận lại: bet × (1 + k). Mặt không xuất hiện → mất cược (đã trừ khi lock).
        let winPayout = 0;   // Tổng tiền hoàn (gốc + thưởng) cho các ô trúng
        for (const face of BAUCUA_FACES) {
            const betOnFace = playerBets[face];
            const diceMatchCount = diceCount[face];
            if (betOnFace > 0 && diceMatchCount > 0) {
                // Hoàn gốc + thưởng: bet × (1 + k)
                winPayout += betOnFace * (1 + diceMatchCount);
            }
        }

        // Cộng tiền hoàn cho ô trúng
        player.points += winPayout;

        // roundPoints = lãi ròng = -totalBet + winPayout
        player.roundPoints = -player.lockedBetsCount + winPayout;

        playerResults.push({
            userId: player.userId,
            username: player.username,
            displayName: player.displayName,
            betCount: player.lockedBetsCount,
            hitCount: winPayout,
            roundPoints: player.roundPoints,
        });

        console.log(`[BC] Player ${player.username}: bet ${player.lockedBetsCount}, payout ${winPayout}, roundPoints: ${player.roundPoints}, totalPoints: ${player.points}`);
    }

    // Những người không cược
    for (const [playerId, player] of room.players) {
        if (!room.bets.has(playerId)) {
            player.roundPoints = 0;
            playerResults.push({
                userId: player.userId,
                username: player.username,
                displayName: player.displayName,
                betCount: 0,
                hitCount: 0,
                roundPoints: 0,
            });
        }
    }

    // Add to history với player results
    const round: BauCuaRound = {
        roundNumber: room.roundNumber,
        result: room.currentRoll!,
        totalBets: { ...room.totalsByFace },
        timestamp: Date.now(),
        playerResults,
    };
    room.history.push(round);

    // Keep history bounded
    if (room.history.length > room.maxHistoryRounds) {
        room.history = room.history.slice(-room.maxHistoryRounds);
    }

    addSystemMessage(room, `Kết quả: ${room.currentRoll!.join(", ")}!`);

    auditLog({
        roomId: room.id,
        roomCode: room.code,
        userId: hostUserId,
        username: hostUsername,
        action: "REVEAL",
        payload: {
            result: room.currentRoll,
            roundNumber: room.roundNumber,
            playerResults,
        },
    });

    io.to(`bc:room:${room.id}`).emit("bc:reveal", {
        result: room.currentRoll,
        revealAt: room.revealAt,
        playerResults,
    });

    // Auto move to ROUND_END after 5 seconds
    setTimeout(() => {
        if (room.phase === BauCuaPhase.REVEAL && bauCuaRooms.has(room.id)) {
            room.phase = BauCuaPhase.ROUND_END;
            addSystemMessage(room, "Ván kết thúc. Chờ chủ phòng bắt đầu ván mới.");

            io.to(`bc:room:${room.id}`).emit("bc:phase_change", {
                phase: room.phase,
            });

            // Broadcast full state
            for (const [userId] of room.players) {
                const state = buildRoomState(room, userId);
                io.to(`bc:user:${userId}`).emit("bc:room_state", state);
            }
        }
    }, 5000);

    // Broadcast full state
    for (const [userId] of room.players) {
        const state = buildRoomState(room, userId);
        io.to(`bc:user:${userId}`).emit("bc:room_state", state);
    }

    console.log(`[BC] Revealed in room ${room.code}: ${room.currentRoll!.join(", ")}`);
}

/**
 * Get room by code (utility for other modules)
 */
export function getBauCuaRoomByCode(code: string): BauCuaRoom | undefined {
    const roomId = roomCodeToId.get(code.toUpperCase());
    if (!roomId) return undefined;
    return bauCuaRooms.get(roomId);
}

/**
 * Check if a room code is for Bầu Cua
 */
export function isBauCuaRoom(code: string): boolean {
    return roomCodeToId.has(code.toUpperCase());
}
