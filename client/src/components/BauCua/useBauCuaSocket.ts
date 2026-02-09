// client/src/components/BauCua/useBauCuaSocket.ts
// Custom hook for Bầu Cua socket management

import { useEffect, useState, useCallback, useRef } from "react";
import { getSocket } from "../../lib/socket";
import type { Socket } from "socket.io-client";
import type {
    BauCuaRoomState,
    BauCuaFace,
    BauCuaChatMessage,
    BauCuaPhase,
    BauCuaFinalSettlement,
    BauCuaBets,
} from "./types";

interface UseBauCuaSocketReturn {
    socket: Socket | null;
    isConnected: boolean;
    roomState: BauCuaRoomState | null;
    error: string | null;
    finalSettlements: BauCuaFinalSettlement[] | null;

    // Actions
    createRoom: (roomName: string) => void;
    joinRoom: (roomCode: string) => void;
    leaveRoom: () => void;
    setReady: (ready: boolean) => void;
    placeBet: (face: BauCuaFace, amount: number) => void;
    startGame: () => void;
    lockBets: () => void;
    shake: () => void;
    updateLid: (progress: number) => void;
    reveal: () => void;
    newRound: () => void;
    cancelRoom: () => void;
    endRoom: () => void;
    sendChat: (message: string) => void;
    rejoin: (roomCode: string) => void;
    clearSettlements: () => void;
    addPoints: (targetUserId: string, amount: number) => void;
    transferHost: (newHostUserId: string) => void;
}

export function useBauCuaSocket(): UseBauCuaSocketReturn {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [roomState, setRoomState] = useState<BauCuaRoomState | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [finalSettlements, setFinalSettlements] = useState<BauCuaFinalSettlement[] | null>(null);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        let cleanup = false;

        const initSocket = async () => {
            try {
                const s = await getSocket();
                if (cleanup) return;

                socketRef.current = s;
                setSocket(s);
                setIsConnected(s.connected);

                // Connection events
                s.on("connect", () => {
                    if (!cleanup) setIsConnected(true);
                });

                s.on("disconnect", () => {
                    if (!cleanup) setIsConnected(false);
                });

                // Bầu Cua events
                s.on("bc:room_state", (state: BauCuaRoomState) => {
                    console.log("[BC] Room state received, phase:", state.room.phase, "lidProgress:", state.lidProgress);
                    if (!cleanup) {
                        setRoomState(state);
                        setError(null);
                    }
                });

                s.on("bc:room_created", (data: { roomCode: string; roomId: string }) => {
                    console.log("[BC] Room created:", data.roomCode);
                });

                s.on("bc:action_error", (err: { event: string; code: string; message: string }) => {
                    if (!cleanup) {
                        setError(err.message);
                        console.error("[BC] Error:", err);
                    }
                });

                s.on("bc:phase_change", (data: { phase: BauCuaPhase;[key: string]: any }) => {
                    if (!cleanup) {
                        setRoomState(prev => prev ? {
                            ...prev,
                            room: { ...prev.room, phase: data.phase },
                            bettingEndsAt: data.bettingEndsAt ?? prev.bettingEndsAt,
                            roundNumber: data.roundNumber ?? prev.roundNumber,
                        } : null);
                    }
                });

                s.on("bc:bet_placed", (data: {
                    face: BauCuaFace;
                    amount: number;
                    playerName: string;
                    userId: string;
                    totalsByFace: Record<BauCuaFace, number>;
                    playerBets?: BauCuaBets;
                }) => {
                    if (!cleanup) {
                        setRoomState(prev => {
                            if (!prev) return null;
                            // Update allPlayerBets with the bettor's new bets
                            let updatedAllBets = prev.allPlayerBets || [];
                            if (data.playerBets) {
                                const existingIdx = updatedAllBets.findIndex(b => b.userId === data.userId);
                                if (existingIdx >= 0) {
                                    updatedAllBets = updatedAllBets.map((b, i) =>
                                        i === existingIdx ? { ...b, bets: data.playerBets! } : b
                                    );
                                } else {
                                    updatedAllBets = [...updatedAllBets, {
                                        userId: data.userId,
                                        username: data.playerName,
                                        displayName: data.playerName,
                                        bets: data.playerBets,
                                    }];
                                }
                            }
                            return {
                                ...prev,
                                totalsByFace: data.totalsByFace,
                                allPlayerBets: updatedAllBets,
                            };
                        });
                    }
                });

                s.on("bc:shake_start", (data: { shakeStartAt: number; shakeDurationMs: number }) => {
                    if (!cleanup) {
                        setRoomState(prev => prev ? {
                            ...prev,
                            shakeStartAt: data.shakeStartAt,
                            shakeDurationMs: data.shakeDurationMs,
                        } : null);
                    }
                });

                s.on("bc:lid_progress", (data: { progress: number; updatedAt: number }) => {
                    console.log("[BC] Lid progress:", data.progress);
                    if (!cleanup) {
                        setRoomState(prev => prev ? {
                            ...prev,
                            lidProgress: data.progress,
                            lidUpdatedAt: data.updatedAt,
                        } : null);
                    }
                });

                s.on("bc:reveal", (data: {
                    result: BauCuaFace[];
                    revealAt: number;
                    playerResults?: Array<{
                        userId: string;
                        username: string;
                        displayName: string | null;
                        betCount: number;
                        hitCount: number;
                        roundPoints: number;
                    }>;
                }) => {
                    console.log("[BC] REVEAL received:", data.result, "playerResults:", data.playerResults?.length);
                    if (!cleanup) {
                        setRoomState(prev => prev ? {
                            ...prev,
                            room: { ...prev.room, phase: "REVEAL" },
                            currentRoll: data.result,
                            revealAt: data.revealAt,
                            lidProgress: 1,
                            lastRoundResults: data.playerResults || [],
                        } : null);
                    }
                });

                s.on("bc:suspense_peak", () => {
                    // Trigger suspense effect (handled by UI)
                    console.log("[BC] Suspense peak!");
                });

                s.on("bc:chat_message", (msg: BauCuaChatMessage) => {
                    if (!cleanup) {
                        setRoomState(prev => prev ? {
                            ...prev,
                            chat: [...prev.chat.slice(-49), msg],
                        } : null);
                    }
                });

                s.on("bc:room_cancelled", (data: { message: string }) => {
                    if (!cleanup) {
                        setRoomState(null);
                        setError(data.message);
                    }
                });

                s.on("bc:room_ended", (data: {
                    message: string;
                    settlements: BauCuaFinalSettlement[];
                    totalRounds: number;
                }) => {
                    console.log("[BC] Room ended:", data);
                    if (!cleanup) {
                        setFinalSettlements(data.settlements);
                        setRoomState(null);
                    }
                });

                s.on("bc:host_transferred", (data: {
                    oldHostId: string;
                    newHostId: string;
                    newHostUsername: string;
                    newHostDisplayName: string | null;
                }) => {
                    console.log("[BC] Host transferred:", data);
                    // Room state will be updated via bc:room_state broadcast
                    // This event is mainly for notifications/animations if needed
                });

            } catch (e) {
                console.error("[BC] Socket init failed:", e);
                if (!cleanup) setError("Không thể kết nối máy chủ");
            }
        };

        initSocket();

        return () => {
            cleanup = true;
            if (socketRef.current) {
                socketRef.current.off("bc:room_state");
                socketRef.current.off("bc:room_created");
                socketRef.current.off("bc:action_error");
                socketRef.current.off("bc:phase_change");
                socketRef.current.off("bc:bet_placed");
                socketRef.current.off("bc:shake_start");
                socketRef.current.off("bc:lid_progress");
                socketRef.current.off("bc:reveal");
                socketRef.current.off("bc:suspense_peak");
                socketRef.current.off("bc:chat_message");
                socketRef.current.off("bc:room_cancelled");
                socketRef.current.off("bc:room_ended");
                socketRef.current.off("bc:host_transferred");
            }
        };
    }, []);

    // Actions
    const createRoom = useCallback((roomName: string) => {
        if (socketRef.current) {
            socketRef.current.emit("bc:create_room", { roomName });
        }
    }, []);

    const joinRoom = useCallback((roomCode: string) => {
        if (socketRef.current) {
            socketRef.current.emit("bc:join_room", { roomCode: roomCode.toUpperCase() });
        }
    }, []);

    const leaveRoom = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.emit("bc:leave_room");
            setRoomState(null);
        }
    }, []);

    const setReady = useCallback((ready: boolean) => {
        if (socketRef.current) {
            socketRef.current.emit("bc:set_ready", { ready });
        }
    }, []);

    const placeBet = useCallback((face: BauCuaFace, amount: number) => {
        if (socketRef.current) {
            socketRef.current.emit("bc:place_bet", { face, amount });
        }
    }, []);

    const startGame = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.emit("bc:start_game");
        }
    }, []);

    const lockBets = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.emit("bc:lock_bets");
        }
    }, []);

    const shake = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.emit("bc:shake");
        }
    }, []);

    const updateLid = useCallback((progress: number) => {
        console.log("[BC] Emitting bc:update_lid with progress:", progress);
        if (socketRef.current) {
            socketRef.current.emit("bc:update_lid", { progress });
        }
    }, []);

    const reveal = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.emit("bc:do_reveal");
        }
    }, []);

    const newRound = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.emit("bc:new_round");
        }
    }, []);

    const cancelRoom = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.emit("bc:cancel_room");
            setRoomState(null);
        }
    }, []);

    const endRoom = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.emit("bc:end_room");
        }
    }, []);

    const sendChat = useCallback((message: string) => {
        if (socketRef.current && message.trim()) {
            socketRef.current.emit("bc:send_chat", { message: message.trim() });
        }
    }, []);

    const rejoin = useCallback((roomCode: string) => {
        if (socketRef.current) {
            socketRef.current.emit("bc:rejoin", { roomCode });
        }
    }, []);

    const clearSettlements = useCallback(() => {
        setFinalSettlements(null);
    }, []);

    const addPoints = useCallback((targetUserId: string, amount: number) => {
        if (socketRef.current) {
            socketRef.current.emit("bc:add_points", { targetUserId, amount });
        }
    }, []);

    const transferHost = useCallback((newHostUserId: string) => {
        if (socketRef.current) {
            socketRef.current.emit("bc:transfer_host", { newHostUserId });
        }
    }, []);

    return {
        socket,
        isConnected,
        roomState,
        error,
        finalSettlements,
        createRoom,
        joinRoom,
        leaveRoom,
        setReady,
        placeBet,
        startGame,
        lockBets,
        shake,
        updateLid,
        reveal,
        addPoints,
        transferHost,
        newRound,
        cancelRoom,
        endRoom,
        sendChat,
        rejoin,
        clearSettlements,
    };
}
