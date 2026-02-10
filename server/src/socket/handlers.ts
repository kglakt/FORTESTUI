import type { Server, Socket } from "socket.io";
import { prisma } from "../prisma.js";
import { env } from "../env.js";
import { IdempotencyStore } from "../utils/idempotency.js";
import { sanitizeChatText } from "../utils/sanitize.js";
import { createRoomSchema, joinRoomSchema, lockTicketSchema, changeTicketSchema, requestIdSchema, setStatusSchema, sendMessageSchema, transferHostSchema } from "./validation.js";
import type { RoomSettings, RoomView, PlayerView, TicketView, GameView } from "./types.js";
import { Prisma } from "@prisma/client";
import { ActivityStatus, ChatType, MemberRole, RoomStatus } from "./types.js";


const STICKERS = [
    // Kido
    "kido_heart", "kido_hug", "kido_star", "kido_party",
    "kido_love", "kido_ok", "kido_wow", "kido_fire",
    "kido_smile", "kido_clap", "kido_gg", "kido_hi",
    "kido_dance", "kido_cheer",
    // Cats
    "cat_ok", "cat_cry", "cat_sus", "cat_love",
    // Text
    "text_bingo", "text_kinh", "text_haha", "text_sad"
];

type AuthedSocket = Socket & {
    data: {
        userId: string;
        username: string;
        roomId?: string;
        roomCode?: string;
        chatLastSentAt?: number;
    };
};

function roomCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
}

function genTicketNumbers(): number[] {
    const rows = 9;
    const cols = 9;

    // 1. Generate Target Column Counts (Sum=45, Min=4, Max=6)
    const colCounts = new Array(9).fill(5); // Start with 5,5,5...
    for (let i = 0; i < 20; i++) {
        // Perturb to get variation
        const c1 = Math.floor(Math.random() * 9);
        const c2 = Math.floor(Math.random() * 9);
        if (c1 !== c2) {
            if (colCounts[c1] < 6 && colCounts[c2] > 4) {
                colCounts[c1]++;
                colCounts[c2]--;
            }
        }
    }

    // 2. Generate Layout (9x9 grid of 0/1)
    let layout: number[][] = [];
    let success = false;

    // Retry loop to ensure valid layout
    while (!success) {
        layout = Array.from({ length: rows }, () => new Array(cols).fill(0));
        const currentCounts: number[] = [...colCounts];
        let possible = true;

        for (let r = 0; r < rows; r++) {
            // Identify candidates: cols that still need numbers
            let candidates = currentCounts
                .map((count, idx) => ({ count, idx }))
                .filter(x => x.count > 0);

            if (candidates.length < 5) {
                possible = false;
                break;
            }

            // Heuristic: Pick columns with highest remaining needs
            // Add randomness to sorting to vary patterns
            candidates.sort((a, b) => {
                // Primary: Remaining count (Descending)
                // Secondary: Random noise
                return (b.count + Math.random()) - (a.count + Math.random());
            });

            // Pick top 5
            const picked = candidates.slice(0, 5);
            for (const p of picked) {
                layout[r]![p.idx] = 1;
                currentCounts[p.idx]!--;
            }
        }

        if (possible && currentCounts.every(c => c === 0)) {
            success = true;
        }
    }

    // 3. Fill Numbers
    const grid = new Array(81).fill(0);
    const getRange = (c: number): [number, number] => {
        if (c === 0) return [1, 9];
        if (c === 8) return [80, 90];
        return [c * 10, c * 10 + 9];
    };

    for (let c = 0; c < 9; c++) {
        const rowsWithCol: number[] = [];
        for (let r = 0; r < 9; r++) {
            if (layout[r]![c] === 1) rowsWithCol.push(r);
        }

        const count = rowsWithCol.length;
        const [min, max] = getRange(c);

        // Generate unique numbers
        const nums = new Set<number>();
        while (nums.size < count) {
            nums.add(Math.floor(Math.random() * (max - min + 1)) + min);
        }

        // Sort numbers for the column (Standard Loto format)
        const sorted = Array.from(nums).sort((a, b) => a - b);

        rowsWithCol.forEach((r, idx) => {
            grid[r * 9 + c] = sorted[idx]!;
        });
    }

    return grid;
}

function last<T>(arr: T[]): T | null {
    return arr.length ? arr[arr.length - 1]! : null;
}

async function buildRoomState(roomId: string, userId: string) {
    const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: {
            members: { include: { user: true } },
            tickets: true,
            gameState: true,
            chatMessages: { orderBy: { createdAt: "asc" }, take: 50, include: { user: true } }
        }
    });
    if (!room) return null;

    const settings = JSON.parse(room.settingsJson) as RoomSettings;

    const roomView: RoomView = {
        id: room.id,
        code: room.code,
        name: room.name,
        status: room.status as RoomStatus,
        settings,
        adminUserId: room.adminUserId
    };

    const players: PlayerView[] = room.members
        .map((m: any) => ({
            user: {
                id: m.user.id,
                username: m.user.username,
                displayName: m.user.displayName ?? null,
                avatar: m.user.avatar ?? null
            },
            role: m.role as MemberRole,
            activityStatus: m.activityStatus as ActivityStatus,
            lastSeenAt: m.lastSeenAt.toISOString(),
            lockedTicketId: m.lockedTicketId ?? null
        }))
        .sort((a: any, b: any) => (a.role === "ADMIN" && b.role !== "ADMIN" ? -1 : a.role !== "ADMIN" && b.role === "ADMIN" ? 1 : 0));

    const tickets: TicketView[] = room.tickets
        .sort((a: any, b: any) => a.index - b.index)
        .map((t: any) => ({
            id: t.id,
            index: t.index,
            data: JSON.parse(t.dataJson),
            lockedByUserId: t.lockedByUserId ?? null
        }));

    const gs = room.gameState;
    const drawn = gs ? JSON.parse(gs.drawnNumbersJson) : [];
    const winners = gs ? JSON.parse(gs.winnersJson) : [];

    const game: GameView = {
        startedAt: gs?.startedAt?.toISOString() ?? null,
        drawnNumbers: drawn,
        winnerUserId: gs?.winnerUserId ?? null,
        winners,
        endedAt: gs?.endedAt?.toISOString() ?? null,
        lastNumber: last(drawn)
    };

    const me = room.members.find((m: any) => m.userId === userId);
    const myRole = me?.role ?? MemberRole.PLAYER;
    const myLockedTicketId = me?.lockedTicketId ?? null;
    const myStatus = me?.activityStatus ?? ActivityStatus.IN_LOBBY;

    const chat = room.chatMessages.map((msg: any) => ({
        id: msg.id,
        type: msg.type,
        content: msg.content,
        createdAt: msg.createdAt.toISOString(),
        user: msg.user
            ? { id: msg.user.id, username: msg.user.username, displayName: msg.user.displayName ?? null, avatar: msg.user.avatar ?? null }
            : null
    }));

    return { room: roomView, players, tickets, game, me: { role: myRole, lockedTicketId: myLockedTicketId, status: myStatus }, chat };
}

function computeLines(ticket: number[], drawnSet: Set<number>) {
    // ticket length 81 -> 9x9
    // Standard Vietnamese Loto: Check for any Row full (Kinh)
    const lines: number[][] = [];
    const rows = 9;
    const cols = 9;

    for (let r = 0; r < rows; r++) {
        const rowIndices: number[] = [];
        for (let c = 0; c < cols; c++) {
            // Only care about indices that have numbers!
            const idx = r * cols + c;
            if (ticket[idx] !== 0) {
                rowIndices.push(idx);
            }
        }
        if (rowIndices.length > 0) {
            lines.push(rowIndices);
        } // else empty row? should not happen based on gen logic
    }

    const matchesLine = (idxs: number[]) => idxs.every(i => drawnSet.has(ticket[i]!));
    // Full house check? "Kinh" usually means Row. 
    // Usually winning full game means Full Sheet (all numbers).
    // Let's keep "fullHouse" as "All numbers on ticket".
    const allNumbers = ticket.filter(n => n !== 0);
    const fullHouse = allNumbers.every(n => drawnSet.has(n));

    const matchedLines = lines.filter(matchesLine);
    return { matchedLines, fullHouse };
}

interface OnlineUser {
    userId: string;
    username: string;
    displayName?: string;
    avatar?: string | null;
    status: string;
    roomId?: string;
}
const onlineUsers = new Map<string, OnlineUser>();

export function registerSocketHandlers(io: Server) {
    const idem = new IdempotencyStore(2 * 60_000); // 2 min

    const broadcastOnlineUsers = () => {
        io.emit("online_users_update", Array.from(onlineUsers.values()));
    };

    const updateUserStatus = (userId: string, status: string, roomId?: string) => {
        const user = onlineUsers.get(userId);
        if (user) {
            user.status = status;
            if (roomId !== undefined) user.roomId = roomId;
            if (status === "Sảnh chờ") delete user.roomId;
            onlineUsers.set(userId, user);
            broadcastOnlineUsers();
        }
    };

    io.on("connection", async (socket: AuthedSocket) => {
        const userId = socket.data.userId;

        // Fetch latest user info for displayName
        const user = await prisma.user.findUnique({ where: { id: userId } });
        const displayName = user?.displayName || socket.data.username;
        const avatar = user?.avatar || null;

        // Track Online User
        // Always update/overwrite to ensure fresh displayName
        onlineUsers.set(userId, {
            userId,
            username: socket.data.username,
            displayName: displayName,
            avatar,
            status: "Sảnh chờ"
        });
        broadcastOnlineUsers();

        socket.on("user_status_update", (status: string) => {
            updateUserStatus(userId, status);
        });

        // Single Session Enforcement: Kick other sockets with same userId
        const sockets = await io.fetchSockets();
        for (const s of sockets) {
            if (s.id !== socket.id && (s.data as any).userId === userId) {
                s.emit("force_disconnect", { reason: "Tài khoản này đã được đăng nhập từ thiết bị khác." });
                s.disconnect(true);
            }
        }

        const emitError = (event: string, code: string, message: string, requestId?: string) => {
            socket.emit("action_error", { event, code, message, requestId: requestId ?? null });
        };

        const broadcastPlayers = async (roomId: string) => {
            const state = await buildRoomState(roomId, userId);
            if (!state) return;
            io.to(roomId).emit("players_update", state.players);
        };

        const broadcastRoomInfo = async (roomId: string) => {
            const state = await buildRoomState(roomId, userId);
            if (!state) return;
            io.to(roomId).emit("room_update", state.room);
        }

        const broadcastGame = async (roomId: string) => {
            const state = await buildRoomState(roomId, userId);
            if (!state) return;
            io.to(roomId).emit("game_state", state.game);
        };

        const broadcastTickets = async (roomId: string) => {
            const state = await buildRoomState(roomId, userId);
            if (!state) return;
            io.to(roomId).emit("ticket_update", state.tickets);
        };

        const systemMessage = async (roomId: string, content: string) => {
            const msg = await prisma.chatMessage.create({
                data: { roomId, type: ChatType.system, content }
            });
            io.to(roomId).emit("system_message", {
                id: msg.id,
                type: msg.type,
                content: msg.content,
                createdAt: msg.createdAt.toISOString(),
                user: null
            });
        };

        socket.on("create_room", async (payload: any) => {
            console.log("Receive create_room:", payload);
            const parsed = createRoomSchema.safeParse(payload);
            if (!parsed.success) {
                console.error("Invalid input:", parsed.error);
                return emitError("create_room", "invalid_input", "Invalid input");
            }

            const { adminKey, roomName, ticketCount, playerLimit, winRule, autoDrawSeconds, allowMultiWinner } = parsed.data;
            // Strict check - Remove Admin Key Check
            // if (adminKey?.trim() !== env.ADMIN_KEY) { ... }

            // generate unique code
            let code = roomCode();
            for (let i = 0; i < 5; i++) {
                const exists = await prisma.room.findUnique({ where: { code } });
                if (!exists) break;
                code = roomCode();
            }

            console.log("Creating room in DB:", code);
            try {
                const settings: RoomSettings = {
                    ticketCount,
                    playerLimit,
                    winRule,
                    autoDrawSeconds: autoDrawSeconds ?? 0,
                    allowMultiWinner: allowMultiWinner ?? false
                };

                const room = await prisma.room.create({
                    data: {
                        code,
                        name: roomName,
                        adminUserId: userId,
                        status: RoomStatus.LOBBY,
                        settingsJson: JSON.stringify(settings),
                        members: {
                            create: {
                                userId,
                                role: MemberRole.ADMIN,
                                activityStatus: ActivityStatus.IN_LOBBY
                            }
                        },
                        gameState: {
                            create: {
                                drawnNumbersJson: JSON.stringify([]),
                                winnersJson: JSON.stringify([])
                            }
                        },
                        tickets: {
                            create: Array.from({ length: ticketCount }, (_, idx) => ({
                                index: idx + 1,
                                dataJson: JSON.stringify(genTicketNumbers())
                            }))
                        }
                    }
                });
                console.log("Room created:", room.id);

                // join socket room
                if (socket.data.roomId) socket.leave(socket.data.roomId);
                socket.data.roomId = room.id;
                socket.data.roomCode = room.code;
                socket.join(room.id);

                await systemMessage(room.id, `Admin đã tạo phòng: ${room.name} (${room.code})`);

                const state = await buildRoomState(room.id, userId);
                if (state) socket.emit("room_state", state);
                await broadcastPlayers(room.id);
            } catch (e) {
                console.error("Error creating room:", e);
                emitError("create_room", "internal_error", "Failed to create room");
            }
        });

        socket.on("join_room", async (payload: any) => {
            try {
                const parsed = joinRoomSchema.safeParse(payload);
                if (!parsed.success) return emitError("join_room", "invalid_input", "Invalid input");

                const code = parsed.data.roomCode.toUpperCase();
                const room = await prisma.room.findUnique({ where: { code } });
                if (!room) return emitError("join_room", "room_not_found", "Room not found");

                const settings = room.settingsJson as unknown as RoomSettings;

                const memberCount = await prisma.roomMember.count({ where: { roomId: room.id } });
                if (memberCount >= settings.playerLimit) return emitError("join_room", "room_full", "Room is full");

                await prisma.roomMember.upsert({
                    where: { roomId_userId: { roomId: room.id, userId } },
                    create: { roomId: room.id, userId, role: MemberRole.PLAYER, activityStatus: ActivityStatus.IN_LOBBY, lastSeenAt: new Date() },
                    update: { lastSeenAt: new Date(), activityStatus: ActivityStatus.IN_LOBBY }
                });

                if (socket.data.roomId) socket.leave(socket.data.roomId);
                socket.data.roomId = room.id;
                socket.data.roomCode = room.code;
                socket.join(room.id);

                // Notify Global Map
                updateUserStatus(userId, "Đã vào phòng chờ", room.code);

                await systemMessage(room.id, `Người chơi đã tham gia phòng.`);

                const state = await buildRoomState(room.id, userId);
                if (state) socket.emit("room_state", state);
                await broadcastPlayers(room.id);
                await broadcastTickets(room.id);
                await broadcastGame(room.id);
            } catch (e) {
                console.error("Join Room Error:", e);
                emitError("join_room", "internal_error", "Failed to join room");
            }
        });

        socket.on("leave_room", async () => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;

            await prisma.roomMember.updateMany({
                where: { roomId, userId },
                data: { activityStatus: ActivityStatus.IN_LOBBY, lastSeenAt: new Date(), lockedTicketId: null }
            });

            // Unlock ticket if any and game not started
            const gs = await prisma.gameState.findUnique({ where: { roomId } });
            const started = !!gs?.startedAt;
            if (!started) {
                const me = await prisma.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } } });
                if (me?.lockedTicketId) {
                    await prisma.ticket.updateMany({
                        where: { id: me.lockedTicketId, roomId, lockedByUserId: userId },
                        data: { lockedByUserId: null, lockedAt: null }
                    });
                }
            }

            socket.leave(roomId);
            socket.data.roomId = undefined;
            socket.data.roomCode = undefined;

            // Notify Global Map
            updateUserStatus(userId, "Sảnh chờ");

            await systemMessage(roomId, `Người chơi đã rời phòng.`);
            await broadcastPlayers(roomId);
            await broadcastTickets(roomId);
        });

        socket.on("set_activity_status", async (payload: any) => {
            if (!socket.data.roomId) return;
            const parsed = setStatusSchema.safeParse(payload);
            if (!parsed.success) return;

            await prisma.roomMember.updateMany({
                where: { roomId: socket.data.roomId, userId },
                data: { activityStatus: parsed.data.status as ActivityStatus, lastSeenAt: new Date() }
            });

            // Notify Global Map
            const statusMap: Record<string, string> = {
                "IN_LOBBY": "Đã vào phòng chờ",
                "SELECTING_TICKET": "Đang chọn vé",
                "TICKET_LOCKED_WAITING": "Chờ Admin bắt đầu",
                "IN_GAME": "Trong trận"
            };
            const s = statusMap[parsed.data.status] || "Trong phòng chờ";
            updateUserStatus(userId, s, socket.data.roomCode);

            await broadcastPlayers(socket.data.roomId);
        });

        socket.on("lock_ticket", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = lockTicketSchema.safeParse(payload);
            if (!parsed.success) return emitError("lock_ticket", "invalid_input", "Invalid input");

            const { ticketId, requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:lock:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const room = await prisma.room.findUnique({ where: { id: roomId } });
            if (!room) return emitError("lock_ticket", "room_not_found", "Room not found");

            const gs = await prisma.gameState.findUnique({ where: { roomId } });
            const drawn = gs?.drawnNumbersJson ? JSON.parse(gs.drawnNumbersJson) : [];
            if (drawn.length > 0) return emitError("lock_ticket", "game_started", "Game already started", requestId);

            const me = await prisma.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } } });
            if (!me) return emitError("lock_ticket", "not_member", "Not a member", requestId);
            if (me.lockedTicketId) return emitError("lock_ticket", "already_locked", "Already locked a ticket", requestId);

            try {
                await prisma.$transaction(async (tx: any) => {
                    const locked = await tx.ticket.updateMany({
                        where: { id: ticketId, roomId, lockedByUserId: null },
                        data: { lockedByUserId: userId, lockedAt: new Date() }
                    });
                    if (locked.count !== 1) throw new Error("ticket_taken");

                    await tx.roomMember.update({
                        where: { roomId_userId: { roomId, userId } },
                        data: { lockedTicketId: ticketId, activityStatus: ActivityStatus.TICKET_LOCKED_WAITING, lastSeenAt: new Date() }
                    });
                });

                await systemMessage(roomId, `Một người chơi đã khóa vé.`);
                await broadcastTickets(roomId);
                await broadcastPlayers(roomId);

                // Notify Global Map
                updateUserStatus(userId, "Chờ Admin bắt đầu", socket.data.roomCode);

                const state = await buildRoomState(roomId, userId);
                if (state) socket.emit("room_state", state);
            } catch (e) {
                const msg = (e as Error).message;
                if (msg === "ticket_taken") return emitError("lock_ticket", "ticket_taken", "Ticket already locked", requestId);
                return emitError("lock_ticket", "lock_failed", "Lock failed", requestId);
            }
        });

        socket.on("unlock_ticket", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = requestIdSchema.safeParse(payload);
            if (!parsed.success) return emitError("unlock_ticket", "invalid_input", "Invalid input");

            const { requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:unlock:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const gs = await prisma.gameState.findUnique({ where: { roomId } });
            const drawn = gs?.drawnNumbersJson ? JSON.parse(gs.drawnNumbersJson) : [];
            if (drawn.length > 0) return emitError("unlock_ticket", "game_started", "Game already started", requestId);

            const me = await prisma.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } } });
            if (!me?.lockedTicketId) return emitError("unlock_ticket", "no_locked_ticket", "No locked ticket", requestId);

            await prisma.$transaction(async (tx: any) => {
                await tx.ticket.updateMany({
                    where: { id: me.lockedTicketId!, roomId, lockedByUserId: userId },
                    data: { lockedByUserId: null, lockedAt: null }
                });
                await tx.roomMember.update({
                    where: { roomId_userId: { roomId, userId } },
                    data: { lockedTicketId: null, activityStatus: ActivityStatus.SELECTING_TICKET, lastSeenAt: new Date() }
                });
            });

            await systemMessage(roomId, `Một người chơi đã mở khóa vé.`);
            await broadcastTickets(roomId);
            await broadcastPlayers(roomId);

            const state = await buildRoomState(roomId, userId);
            if (state) socket.emit("room_state", state);
        });

        socket.on("change_ticket", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = changeTicketSchema.safeParse(payload);
            if (!parsed.success) return emitError("change_ticket", "invalid_input", "Invalid input");

            const { newTicketId, requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:change:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const gs = await prisma.gameState.findUnique({ where: { roomId } });
            const drawn = gs?.drawnNumbersJson ? JSON.parse(gs.drawnNumbersJson) : [];
            if (drawn.length > 0) return emitError("change_ticket", "game_started", "Game already started", requestId);

            const me = await prisma.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } } });
            if (!me?.lockedTicketId) return emitError("change_ticket", "no_locked_ticket", "No locked ticket", requestId);

            try {
                await prisma.$transaction(async (tx: any) => {
                    await tx.ticket.updateMany({
                        where: { id: me.lockedTicketId!, roomId, lockedByUserId: userId },
                        data: { lockedByUserId: null, lockedAt: null }
                    });

                    const locked = await tx.ticket.updateMany({
                        where: { id: newTicketId, roomId, lockedByUserId: null },
                        data: { lockedByUserId: userId, lockedAt: new Date() }
                    });
                    if (locked.count !== 1) throw new Error("ticket_taken");

                    await tx.roomMember.update({
                        where: { roomId_userId: { roomId, userId } },
                        data: { lockedTicketId: newTicketId, activityStatus: ActivityStatus.TICKET_LOCKED_WAITING, lastSeenAt: new Date() }
                    });
                });

                await systemMessage(roomId, `Một người chơi đã đổi vé.`);
                await broadcastTickets(roomId);
                await broadcastPlayers(roomId);

                const state = await buildRoomState(roomId, userId);
                if (state) socket.emit("room_state", state);
            } catch (e) {
                const msg = (e as Error).message;
                if (msg === "ticket_taken") return emitError("change_ticket", "ticket_taken", "Ticket already locked", requestId);
                return emitError("change_ticket", "change_failed", "Change failed", requestId);
            }
        });

        socket.on("start_game", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = requestIdSchema.safeParse(payload);
            if (!parsed.success) return emitError("start_game", "invalid_input", "Invalid input");

            const { requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:start:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const room = await prisma.room.findUnique({ where: { id: roomId } });
            if (!room) return emitError("start_game", "room_not_found", "Room not found", requestId);
            if (room.adminUserId !== userId) return emitError("start_game", "forbidden", "Admin only", requestId);

            const gs = await prisma.gameState.findUnique({ where: { roomId } });
            if (gs?.startedAt) return emitError("start_game", "already_started", "Already started", requestId);

            // must have at least 1 locked ticket
            const lockedCount = await prisma.roomMember.count({ where: { roomId, lockedTicketId: { not: null } } });
            if (lockedCount < 1) return emitError("start_game", "no_locked_ticket", "No one locked a ticket", requestId);

            try {
                const firstNum = Math.floor(Math.random() * 90) + 1;

                await prisma.$transaction(async (tx: any) => {
                    await tx.room.update({ where: { id: roomId }, data: { status: RoomStatus.IN_GAME } });
                    await tx.gameState.update({
                        where: { roomId },
                        data: { startedAt: new Date(), endedAt: null, winnerUserId: null, drawnNumbersJson: JSON.stringify([firstNum]), winnersJson: JSON.stringify([]) }
                    });

                    // players with locked tickets -> IN_GAME, others stay IN_LOBBY
                    await tx.roomMember.updateMany({
                        where: { roomId, lockedTicketId: { not: null } },
                        data: { activityStatus: ActivityStatus.IN_GAME, lastSeenAt: new Date() }
                    });
                    await tx.roomMember.updateMany({
                        where: { roomId, lockedTicketId: null },
                        data: { activityStatus: ActivityStatus.IN_LOBBY, lastSeenAt: new Date() }
                    });
                });

                await systemMessage(roomId, `Trò chơi đã bắt đầu.`);
                await broadcastPlayers(roomId);
                await broadcastGame(roomId);
                await broadcastRoomInfo(roomId);

                const state = await buildRoomState(roomId, userId);
                if (state) socket.emit("room_state", state);
            } catch (e) {
                console.error("Error starting game:", e);
                emitError("start_game", "internal_error", "Failed to start game", requestId);
            }
        });

        socket.on("draw_number", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = requestIdSchema.safeParse(payload);
            if (!parsed.success) return emitError("draw_number", "invalid_input", "Invalid input");

            const { requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:draw:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const room = await prisma.room.findUnique({ where: { id: roomId } });
            if (!room) return emitError("draw_number", "room_not_found", "Room not found", requestId);
            if (room.adminUserId !== userId) return emitError("draw_number", "forbidden", "Admin only", requestId);

            const gs = await prisma.gameState.findUnique({ where: { roomId } });

            // IF INTERMISSION, START GAME
            if (room.status === RoomStatus.INTERMISSION) {
                // Start game logic
                const firstNum = Math.floor(Math.random() * 90) + 1;
                await prisma.$transaction(async (tx: any) => {
                    await tx.room.update({ where: { id: roomId }, data: { status: RoomStatus.IN_GAME } });
                    await tx.gameState.update({
                        where: { roomId },
                        data: { startedAt: new Date(), endedAt: null, winnerUserId: null, drawnNumbersJson: JSON.stringify([firstNum]), winnersJson: JSON.stringify([]) }
                    });

                    // players with locked tickets -> IN_GAME
                    await tx.roomMember.updateMany({
                        where: { roomId, lockedTicketId: { not: null } },
                        data: { activityStatus: ActivityStatus.IN_GAME, lastSeenAt: new Date() }
                    });
                });

                await broadcastGame(roomId);
                await broadcastPlayers(roomId);
                await systemMessage(roomId, `Bắt đầu ván mới! Số đầu tiên: ${firstNum}`);
                return;
            }

            if (!gs?.startedAt) return emitError("draw_number", "not_started", "Game not started", requestId);

            // Check winner
            if (gs.endedAt) return emitError("draw_number", "game_ended", "Game already ended", requestId);
            const winners = (gs.winnersJson ? JSON.parse(gs.winnersJson) : []) as string[];

            let settings: RoomSettings;
            try {
                settings = JSON.parse(room.settingsJson as string);
            } catch {
                // Fallback or error
                settings = { ticketCount: 60, playerLimit: 20, winRule: "ONE_LINE", autoDrawSeconds: 0, allowMultiWinner: false };
            }

            if (!settings.allowMultiWinner && winners.length > 0) {
                return emitError("draw_number", "game_ended", "Game already ended (Winner found)", requestId);
            }

            const drawn = (gs.drawnNumbersJson ? JSON.parse(gs.drawnNumbersJson) : []) as number[];
            const remaining: number[] = [];
            for (let n = 1; n <= 90; n++) if (!drawn.includes(n)) remaining.push(n);

            if (!remaining.length) return emitError("draw_number", "no_remaining", "No remaining numbers", requestId);

            const pick = remaining[Math.floor(Math.random() * remaining.length)]!;
            const next = [...drawn, pick];

            await prisma.gameState.update({
                where: { roomId },
                data: { drawnNumbersJson: JSON.stringify(next) }
            });

            // SUSPENSE CHECK (Sắp Kinh Check)
            const drawnSet = new Set(next);
            const alerts: { username: string, waiting: string, row: number }[] = [];

            // find locked tickets in this room
            const lockedTickets = await prisma.ticket.findMany({
                where: { roomId, lockedByUserId: { not: null } }
            });

            // get username map
            const userIds = lockedTickets.map((t: any) => t.lockedByUserId).filter(Boolean) as string[];
            const users = await prisma.user.findMany({
                where: { id: { in: userIds } },
                select: { id: true, username: true, displayName: true }
            });
            const userMap = new Map<string, string>(users.map((u: any) => [u.id, (u.displayName || u.username) as string]));

            for (const t of lockedTickets) {
                if (!t.lockedByUserId) continue;
                const nameStr = userMap.get(t.lockedByUserId);
                if (!nameStr) continue;

                const nums = JSON.parse(t.dataJson) as number[];

                // Check 9 rows
                for (let r = 0; r < 9; r++) {
                    const rowNums: number[] = [];
                    for (let c = 0; c < 9; c++) {
                        const idx = r * 9 + c;
                        if (nums[idx] !== 0) rowNums.push(nums[idx]!);
                    }
                    if (rowNums.length !== 5) continue; // Should be 5

                    const matches = rowNums.filter(n => drawnSet.has(n!));
                    if (matches.length === 4) {
                        const waiting = rowNums.find(n => !drawnSet.has(n!))!;
                        if (waiting) {
                            let mask = "";
                            if (waiting < 10) {
                                mask = "hàng đơn vị";
                            } else {
                                mask = `${Math.floor(waiting / 10)}x`;
                            }
                            // Allow including all waiting rows for the user, tracking row index for uniqueness
                            alerts.push({ username: nameStr, waiting: mask, row: r });
                        }
                    }
                }
            }

            if (alerts.length > 0) {
                io.to(roomId).emit("suspense_alert", alerts);
            }

            // No auto-check for winners anymore. Players must claim BINGO.

            await broadcastGame(roomId);
        });

        socket.on("claim_bingo", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = requestIdSchema.safeParse(payload);
            if (!parsed.success) return emitError("claim_bingo", "invalid_input", "Invalid input");

            const { requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:bingo:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const room = await prisma.room.findUnique({ where: { id: roomId } });
            if (!room) return emitError("claim_bingo", "room_not_found", "Room not found", requestId);

            let settings: RoomSettings;
            try {
                settings = JSON.parse(room.settingsJson as string);
            } catch {
                settings = { ticketCount: 60, playerLimit: 20, winRule: "ONE_LINE", autoDrawSeconds: 0, allowMultiWinner: false };
            }

            const gs = await prisma.gameState.findUnique({ where: { roomId } });
            if (!gs?.startedAt) return emitError("claim_bingo", "not_started", "Game not started", requestId);

            const winners = (gs.winnersJson ? JSON.parse(gs.winnersJson) : []) as string[];
            if (!settings.allowMultiWinner && winners.length > 0) {
                return emitError("claim_bingo", "already_has_winner", "Already has a winner", requestId);
            }
            if (winners.includes(userId)) return emitError("claim_bingo", "already_winner", "Already winner", requestId);

            const me = await prisma.roomMember.findUnique({
                where: { roomId_userId: { roomId, userId } },
                include: { user: true }
            });
            if (!me?.lockedTicketId) return emitError("claim_bingo", "no_ticket", "No locked ticket", requestId);

            await prisma.roomMember.update({
                where: { roomId_userId: { roomId, userId } },
                data: { activityStatus: ActivityStatus.CLAIMED_BINGO, lastSeenAt: new Date() }
            });
            await broadcastPlayers(roomId);

            const ticket = await prisma.ticket.findUnique({ where: { id: me.lockedTicketId } });
            if (!ticket) return emitError("claim_bingo", "ticket_missing", "Ticket missing", requestId);

            const ticketNums = JSON.parse(ticket.dataJson) as number[];
            const drawn = (gs.drawnNumbersJson ? JSON.parse(gs.drawnNumbersJson) : []) as number[];
            const set = new Set(drawn);

            const { matchedLines, fullHouse } = computeLines(ticketNums, set);

            let ok = false;
            if (settings.winRule === "ONE_LINE") ok = matchedLines.length >= 1;
            if (settings.winRule === "TWO_LINES") ok = matchedLines.length >= 2;
            if (settings.winRule === "FULL_HOUSE") ok = fullHouse;

            if (!ok) {
                await prisma.roomMember.update({
                    where: { roomId_userId: { roomId, userId } },
                    data: { activityStatus: ActivityStatus.IN_GAME, lastSeenAt: new Date() }
                });
                await broadcastPlayers(roomId);

                return socket.emit("bingo_result", {
                    ok: false,
                    rule: settings.winRule,
                    proof: { matchedLineCount: matchedLines.length, fullHouse }
                });
            }

            // winner handling

            const newWinners = [...winners, userId];

            await prisma.$transaction(async (tx: any) => {
                await tx.gameState.update({
                    where: { roomId },
                    data: {
                        winnerUserId: winners.length ? gs.winnerUserId : userId,
                        winnersJson: JSON.stringify(newWinners),
                        endedAt: settings.allowMultiWinner ? null : new Date()
                    }
                });

                await tx.winRecord.create({
                    data: { roomId, userId, rule: settings.winRule }
                });

                await tx.roomMember.update({
                    where: { roomId_userId: { roomId, userId } },
                    data: { activityStatus: ActivityStatus.WINNER, lastSeenAt: new Date() }
                });
            });

            const winnerName = me.user?.displayName || me.user?.username || socket.data.username;
            await systemMessage(roomId, `BINGO! ${winnerName} đã chiến thắng!`);
            io.to(roomId).emit("winner_announce", { userId, username: socket.data.username, displayName: winnerName, rule: settings.winRule });

            if (!settings.allowMultiWinner) {
                await systemMessage(roomId, `Trò chơi đã kết thúc.`);
            }

            await broadcastPlayers(roomId);
            await broadcastGame(roomId);

            return socket.emit("bingo_result", {
                ok: true,
                rule: settings.winRule,
                proof: {
                    matchedLineCount: matchedLines.length,
                    fullHouse,
                    matchedLines: matchedLines.map(line => line.map(i => ticketNums[i]!))
                }
            });
        });

        socket.on("player_ready", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const room = await prisma.room.findUnique({ where: { id: roomId } });
            if (!room) return emitError("player_ready", "room_not_found", "Room not found");

            // Only allow ready if in INTERMISSION or LOBBY (if needed)
            // But main use is INTERMISSION
            if (room.status !== RoomStatus.INTERMISSION && room.status !== RoomStatus.LOBBY) {
                // Ignore if in game? Or maybe allow if late join?
                // For now only strict INTERMISSION/LOBBY
                return;
            }

            const me = await prisma.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } } });
            if (!me?.lockedTicketId) return emitError("player_ready", "no_ticket", "Must have ticket");

            await prisma.roomMember.update({
                where: { roomId_userId: { roomId, userId } },
                data: { activityStatus: ActivityStatus.TICKET_LOCKED_WAITING }
            });
            await broadcastPlayers(roomId);
        });

        socket.on("reset_game", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = requestIdSchema.safeParse(payload);
            if (!parsed.success) return emitError("reset_game", "invalid_input", "Invalid input");

            const { requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:reset:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const room = await prisma.room.findUnique({ where: { id: roomId } });
            if (!room) return emitError("reset_game", "room_not_found", "Room not found", requestId);
            if (room.adminUserId !== userId) return emitError("reset_game", "forbidden", "Admin only", requestId);

            await prisma.$transaction(async (tx: any) => {
                // Set Status to INTERMISSION
                await tx.room.update({ where: { id: roomId }, data: { status: RoomStatus.INTERMISSION } });
                await tx.gameState.update({
                    where: { roomId },
                    data: { startedAt: null, endedAt: null, winnerUserId: null, drawnNumbersJson: JSON.stringify([]), winnersJson: JSON.stringify([]) }
                });

                // Reset player status to IN_LOBBY so they must confirm ready
                await tx.roomMember.updateMany({
                    where: { roomId },
                    data: { activityStatus: ActivityStatus.IN_LOBBY, lastSeenAt: new Date() }
                });
            });

            await systemMessage(roomId, `Đã reset ván -> Chờ người chơi sẵn sàng.`);
            await broadcastTickets(roomId);
            await broadcastPlayers(roomId);
            await broadcastGame(roomId);
            await broadcastRoomInfo(roomId);

            const state = await buildRoomState(roomId, userId);
            if (state) socket.emit("room_state", state);
        });

        socket.on("cancel_room", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = requestIdSchema.safeParse(payload);
            if (!parsed.success) return emitError("cancel_room", "invalid_input", "Invalid input");

            const { requestId } = parsed.data;
            const room = await prisma.room.findUnique({ where: { id: roomId } });
            if (!room) return emitError("cancel_room", "room_not_found", "Room not found", requestId);
            if (room.adminUserId !== userId) return emitError("cancel_room", "forbidden", "Admin only", requestId);

            // Delete everything related to room
            // Cascade delete should handle it if setup correctly, but Prisma might need manual delete if no cascade.
            // Let's assume cascade is not set up perfectly or play it safe by deleting manually if needed, 
            // but usually room deletion cascades to members, tickets, gamestate, etc. if schema is right.
            // Let's check schema first? No time, let's try delete room.

            try {
                // Prisma often requires deleting relations unless OnDelete: Cascade is set.
                // Assuming schema has OnDelete: Cascade. If not, this might fail.
                // Let's check schema quickly if I can... 
                // Actually I don't want to break it if it fails.

                // Let's update status to ENDED and just tell everyone to leave?
                // The user asked for "Hủy phòng" (Cancel Room). Deletion is best.

                await prisma.chatMessage.deleteMany({ where: { roomId } });
                await prisma.ticket.deleteMany({ where: { roomId } });
                await prisma.roomMember.deleteMany({ where: { roomId } });
                await prisma.gameState.deleteMany({ where: { roomId } });
                await prisma.room.delete({ where: { id: roomId } });

                io.to(roomId).emit("room_cancelled", { reason: "Admin cancelled the room" });
                // Do NOT force socket leave immediately, let client handle it or just rely on them navigating away.
                // io.in(roomId).socketsLeave(roomId); 
            } catch (e) {
                console.error("Error cancelling room:", e);
                emitError("cancel_room", "internal_error", "Failed to cancel room", requestId);
            }
        });

        socket.on("transfer_host", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = transferHostSchema.safeParse(payload);
            if (!parsed.success) return emitError("transfer_host", "invalid_input", "Invalid input");

            const { newHostUserId, requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:transfer_host:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const room = await prisma.room.findUnique({ where: { id: roomId } });
            if (!room) return emitError("transfer_host", "room_not_found", "Room not found", requestId);
            if (room.adminUserId !== userId) return emitError("transfer_host", "forbidden", "Chỉ host mới được chuyển quyền", requestId);
            if (newHostUserId === userId) return emitError("transfer_host", "same_user", "Không thể chuyển cho chính mình", requestId);

            // Check new host exists in room
            const newHostMember = await prisma.roomMember.findUnique({
                where: { roomId_userId: { roomId, userId: newHostUserId } },
                include: { user: true }
            });
            if (!newHostMember) return emitError("transfer_host", "user_not_in_room", "Người chơi không có trong phòng", requestId);

            try {
                await prisma.$transaction(async (tx: any) => {
                    // Update Room.adminUserId
                    await tx.room.update({ where: { id: roomId }, data: { adminUserId: newHostUserId } });
                    // Old host -> PLAYER
                    await tx.roomMember.update({
                        where: { roomId_userId: { roomId, userId } },
                        data: { role: MemberRole.PLAYER }
                    });
                    // New host -> ADMIN
                    await tx.roomMember.update({
                        where: { roomId_userId: { roomId, userId: newHostUserId } },
                        data: { role: MemberRole.ADMIN }
                    });
                });

                const newHostName = newHostMember.user.displayName || newHostMember.user.username;
                await systemMessage(roomId, `👑 Quyền chủ phòng đã được chuyển cho ${newHostName}`);

                // Broadcast updated state to everyone
                await broadcastRoomInfo(roomId);
                await broadcastPlayers(roomId);

                // Send full room_state to ALL sockets in the room so me.role updates
                const socketsInRoom = await io.in(roomId).fetchSockets();
                for (const s of socketsInRoom) {
                    const sUserId = (s.data as any).userId;
                    if (sUserId) {
                        const personalState = await buildRoomState(roomId, sUserId);
                        if (personalState) s.emit("room_state", personalState);
                    }
                }

                io.to(roomId).emit("host_transferred", {
                    oldHostUserId: userId,
                    newHostUserId,
                    newHostName
                });
            } catch (e) {
                console.error("Transfer host error:", e);
                emitError("transfer_host", "internal_error", "Chuyển host thất bại", requestId);
            }
        });

        socket.on("send_message", async (payload: any) => {
            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;
            const parsed = sendMessageSchema.safeParse(payload);
            if (!parsed.success) return emitError("send_message", "invalid_input", "Invalid input");

            const { type, content, requestId } = parsed.data;
            const idemKey = `${userId}:${roomId}:chat:${requestId}`;
            if (idem.has(idemKey)) return;
            idem.add(idemKey);

            const now = Date.now();
            const lastAt = socket.data.chatLastSentAt ?? 0;
            if (now - lastAt < env.CHAT_COOLDOWN_MS) {
                return emitError("send_message", "cooldown", "Chat cooldown", requestId);
            }
            socket.data.chatLastSentAt = now;

            const user = await prisma.user.findUnique({ where: { id: userId } });
            if (!user) return emitError("send_message", "unauthorized", "Unauthorized", requestId);

            let msgType: ChatType;
            let msgContent = content;

            if (type === "sticker") {
                if (!STICKERS.includes(content)) return emitError("send_message", "invalid_sticker", "Invalid sticker", requestId);
                msgType = ChatType.sticker;
            } else if (type === "emoji") {
                msgType = ChatType.emoji;
                msgContent = sanitizeChatText(content);
            } else {
                msgType = ChatType.text;
                msgContent = sanitizeChatText(content);
            }

            const msg = await prisma.chatMessage.create({
                data: { roomId, userId, type: msgType, content: msgContent }
            });

            io.to(roomId).emit("message_new", {
                id: msg.id,
                type: msg.type,
                content: msg.content,
                createdAt: msg.createdAt.toISOString(),
                user: {
                    id: user.id,
                    username: user.username,
                    displayName: user.displayName ?? null,
                    avatar: user.avatar ?? null
                }
            });
        });

        socket.on("disconnect", async () => {
            onlineUsers.delete(userId);
            broadcastOnlineUsers();

            if (!socket.data.roomId) return;
            const roomId = socket.data.roomId;

            await prisma.roomMember.updateMany({
                where: { roomId, userId },
                data: { activityStatus: ActivityStatus.DISCONNECTED, lastSeenAt: new Date() }
            });

            await broadcastPlayers(roomId);
        });
    });
}
