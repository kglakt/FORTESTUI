// client/src/pages/baucua/BauCuaRoom.tsx
// Trang phòng chơi Bầu Cua - Polished UI with 3D Bowl

import React, { useEffect, useCallback, useState, useMemo, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { readAuth } from "../../lib/auth";
import {
    useBauCuaSocket,
    useSoundEffects,
    BettingBoard,
    Bowl3D,
    HostControls,
    PlayersList,
    ChatBox,
    HistoryPanel,
    CountdownTimer,
    BetToast,
    pushBetNotification,
    BauCuaFace,
    PhaseProgress,
    ConfirmModal,
    WinConfetti,
    SettlementModal,
    RoundResultsPanel,
    BAUCUA_FACES,
} from "../../components/BauCua";
import { TopBar } from "../../components/TopBar";

export default function BauCuaRoom() {
    const nav = useNavigate();
    const [searchParams] = useSearchParams();
    const auth = readAuth();
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [showWinConfetti, setShowWinConfetti] = useState(false);
    const [winAmount, setWinAmount] = useState(0);
    const [showRoundResults, setShowRoundResults] = useState(false);
    const lastPhaseRef = useRef<string | null>(null);

    // Sound effects
    const { playShake, playReveal, playWin, playBet } = useSoundEffects();

    const {
        socket,
        isConnected,
        roomState,
        error,
        joinRoom,
        leaveRoom,
        setReady,
        placeBet,
        startGame,
        lockBets,
        shake,
        updateLid,
        reveal,
        newRound,
        cancelRoom,
        endRoom,
        finalSettlements,
        clearSettlements,
        sendChat,
        rejoin,
        addPoints,
        transferHost,
    } = useBauCuaSocket();

    // Check auth
    useEffect(() => {
        if (!auth) {
            nav("/login");
        }
    }, [auth, nav]);

    // Auto join from URL param
    useEffect(() => {
        const roomCode = searchParams.get("room");
        if (roomCode && socket && isConnected && !roomState) {
            console.log("[BC Room] Auto-joining room:", roomCode);
            toast.loading(`Đang vào phòng ${roomCode}...`, { id: "join-room" });
            joinRoom(roomCode);
        }
    }, [searchParams, socket, isConnected, roomState, joinRoom]);

    // Handle errors
    useEffect(() => {
        if (error) {
            toast.error(error);
        }
    }, [error]);

    // Listen for bet events to show toasts
    useEffect(() => {
        if (!socket) return;

        const handleBetPlaced = (data: {
            face: BauCuaFace;
            amount: number;
            playerName: string;
            userId: string;
        }) => {
            // Don't show toast for own bets
            if (data.userId !== auth?.user?.id) {
                pushBetNotification(data.face, data.amount, data.playerName);
            }
        };

        socket.on("bc:bet_placed", handleBetPlaced);
        return () => {
            socket.off("bc:bet_placed", handleBetPlaced);
        };
    }, [socket, auth?.user?.id]);

    // Clear joining toast when room state arrives
    useEffect(() => {
        if (roomState) {
            toast.dismiss("join-room");
        }
    }, [roomState]);

    // Handle leave
    const handleLeave = useCallback(() => {
        leaveRoom();
        nav("/baucua");
    }, [leaveRoom, nav]);

    // Handle cancel with modal
    const handleCancelConfirm = useCallback(() => {
        cancelRoom();
        setShowCancelModal(false);
        nav("/baucua");
    }, [cancelRoom, nav]);

    // Calculate win amount and play sounds when phase changes
    useEffect(() => {
        if (!roomState) return;

        const currentPhase = roomState.room.phase;
        const currentRoll = roomState.currentRoll;
        const myBets = roomState.myBets;
        const prevPhase = lastPhaseRef.current;

        // Play shake sound when entering SHAKING phase
        if (currentPhase === "SHAKING" && prevPhase !== "SHAKING") {
            playShake();
        }

        // Play reveal sound when entering REVEAL phase
        if (currentPhase === "REVEAL" && prevPhase !== "REVEAL") {
            playReveal();
        }

        // Only trigger win calculation on phase transition TO REVEAL
        if (currentPhase === "REVEAL" && prevPhase !== "REVEAL" && currentRoll) {
            // Count occurrences of each face in the roll
            const faceCount: Record<BauCuaFace, number> = {
                BAU: 0, CUA: 0, TOM: 0, CA: 0, GA: 0, NAI: 0
            };
            currentRoll.forEach(face => {
                faceCount[face]++;
            });

            // Tính lãi ròng: mặt trúng k lần → lãi = k × bet, không trúng → thua = -bet
            let netProfit = 0;
            BAUCUA_FACES.forEach(face => {
                const betAmount = myBets[face] || 0;
                if (betAmount <= 0) return;
                const count = faceCount[face];
                if (count > 0) {
                    netProfit += betAmount * count;  // lãi = k × bet
                } else {
                    netProfit -= betAmount;           // thua = -bet
                }
            });

            if (netProfit > 0) {
                setWinAmount(netProfit);
                setShowWinConfetti(true);
                // Play win sound after a short delay
                setTimeout(() => playWin(), 500);
            }

            // Auto show round results for host
            if (roomState.isHost && roomState.lastRoundResults?.length) {
                setTimeout(() => setShowRoundResults(true), 1200);
            }
        }

        lastPhaseRef.current = currentPhase;
    }, [roomState, playShake, playReveal, playWin]);

    // Not in room yet - show loading or join form
    if (!roomState) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-rose-900/90 via-red-800/80 to-orange-900/90">
                {/* Noise overlay */}
                <div className="fixed inset-0 opacity-[0.03] pointer-events-none"
                    style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")" }}
                />
                <TopBar />
                <div className="flex items-center justify-center h-[calc(100vh-64px)]">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center"
                    >
                        <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4" />
                        <p className="text-lg text-white/90 font-medium">Đang kết nối...</p>
                        {!isConnected && (
                            <p className="text-sm text-white/50 mt-2">Đang thiết lập kết nối với máy chủ</p>
                        )}
                    </motion.div>
                </div>
            </div>
        );
    }

    const { room, players, myBets, totalsByFace, currentRoll, history, isHost, chat, bettingEndsAt, shakeStartAt, shakeDurationMs, lidProgress, lidUpdatedAt, roundNumber } = roomState;
    const phase = room.phase;

    const readyCount = players.filter(p => p.isReady).length;
    const me = players.find(p => p.userId === auth?.user?.id);
    const myReady = me?.isReady ?? false;

    return (
        <div className="h-screen flex flex-col bg-gradient-to-br from-rose-900/90 via-red-800/80 to-orange-900/90 relative overflow-hidden">
            {/* Noise texture overlay */}
            <div className="fixed inset-0 opacity-[0.03] pointer-events-none z-0"
                style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")" }}
            />

            <TopBar />
            <BetToast />

            {/* Win Confetti Effect */}
            <WinConfetti
                show={showWinConfetti}
                winAmount={winAmount}
                onComplete={() => setShowWinConfetti(false)}
            />

            {/* Cancel Room Modal */}
            <ConfirmModal
                isOpen={showCancelModal}
                title="Hủy phòng?"
                message="Tất cả người chơi sẽ bị đưa ra khỏi phòng. Hành động này không thể hoàn tác."
                confirmText="Hủy phòng"
                cancelText="Quay lại"
                confirmVariant="danger"
                onConfirm={handleCancelConfirm}
                onCancel={() => setShowCancelModal(false)}
            />

            {/* Round Results Panel for Admin/Host */}
            <RoundResultsPanel
                show={showRoundResults}
                playerResults={roomState.lastRoundResults || []}
                allPlayerBets={roomState.allPlayerBets || []}
                currentRoll={currentRoll}
                roundNumber={roundNumber || 1}
                onClose={() => setShowRoundResults(false)}
            />

            {/* Settlement Modal - hiển thị khi kết thúc phòng */}
            <SettlementModal
                isOpen={!!finalSettlements}
                settlements={finalSettlements || []}
                onClose={clearSettlements}
            />

            <main className="relative z-10 flex-1 min-h-0 flex flex-col w-full px-2 sm:px-3 lg:px-4 py-1.5">
                {/* Room Header with Phase Progress - Compact */}
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card rounded-xl p-2 sm:p-2.5 mb-1.5 flex-shrink-0"
                >
                    <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2 sm:gap-3">
                            <h1 className="text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
                                <motion.span
                                    animate={{ rotate: [0, 15, -15, 0] }}
                                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                    className="text-base"
                                >🎲</motion.span>
                                <span className="hidden sm:inline">{room.name}</span>
                            </h1>
                            <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 bg-white/10 rounded-md text-[11px] sm:text-xs">
                                    <span className="text-white/60">Mã:</span>{" "}
                                    <span className="font-mono font-bold text-yellow-400">{room.code}</span>
                                </span>
                                <span className="px-2 py-0.5 bg-white/10 rounded-md text-[11px] sm:text-xs">
                                    <span className="text-white/60">Ván:</span>{" "}
                                    <span className="font-bold text-white">{roundNumber || 1}</span>
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(room.code);
                                    toast.success("Đã copy mã phòng!");
                                }}
                                className="px-2.5 py-1 bg-white/10 hover:bg-white/20 border border-white/10 
                                    rounded-lg text-white text-[11px] sm:text-xs font-medium transition-all hover:scale-105 active:scale-95"
                            >
                                📋 Copy mã
                            </button>
                            {isHost && (phase === "REVEAL" || phase === "ROUND_END") && roomState.lastRoundResults?.length ? (
                                <button
                                    onClick={() => setShowRoundResults(true)}
                                    className="px-2.5 py-1 bg-yellow-500/20 hover:bg-yellow-500/30 border border-yellow-500/30 
                                        rounded-lg text-yellow-300 text-[11px] sm:text-xs font-medium transition-all hover:scale-105 active:scale-95"
                                >
                                    📊 Kết quả
                                </button>
                            ) : null}
                        </div>
                    </div>

                    {/* Phase Stepper */}
                    <PhaseProgress currentPhase={phase} />
                </motion.div>

                {/* Responsive Grid: fills remaining viewport */}
                <div className="flex-1 min-h-0 grid gap-2 lg:gap-3 grid-cols-1 lg:grid-cols-[240px_1fr_240px] xl:grid-cols-[280px_1fr_280px]">
                    {/* Left Column - Players & Controls */}
                    <div className="flex flex-col gap-2 order-2 lg:order-1 min-h-0 overflow-y-auto custom-scrollbar">
                        <PlayersList
                            players={players}
                            currentUserId={auth?.user?.id}
                            isHost={isHost}
                            onSetReady={setReady}
                            myReady={myReady}
                            phase={phase}
                            onAddPoints={addPoints}
                            onTransferHost={transferHost}
                        />
                        <HostControls
                            phase={phase}
                            isHost={isHost}
                            readyCount={readyCount}
                            totalPlayers={players.length}
                            onStartGame={startGame}
                            onLockBets={lockBets}
                            onShake={shake}
                            onOpenLid={() => updateLid(1)}
                            onNewRound={newRound}
                            onCancelRoom={() => setShowCancelModal(true)}
                            onEndRoom={endRoom}
                            onLeaveRoom={handleLeave}
                        />
                    </div>

                    {/* Center Column - Game Area */}
                    <div className="flex flex-col gap-2 order-1 lg:order-2 min-h-0 overflow-y-auto custom-scrollbar">
                        {/* Countdown Timer */}
                        {phase === "BETTING_OPEN" && bettingEndsAt && (
                            <CountdownTimer
                                endTime={bettingEndsAt}
                                label="Thời gian đặt cược"
                            />
                        )}

                        {/* 3D Bowl and Dice */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="glass-card rounded-xl p-2 relative overflow-hidden flex-shrink-0"
                            style={{ maxHeight: '40vh' }}
                        >
                            {/* Ambient glow behind bowl */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className={`w-32 h-32 rounded-full blur-3xl opacity-30 transition-colors duration-1000 ${phase === "SHAKING" ? "bg-red-500 animate-pulse"
                                    : phase === "REVEAL" ? "bg-yellow-400"
                                        : phase === "BETTING_OPEN" ? "bg-emerald-400"
                                            : "bg-white/20"
                                    }`} />
                            </div>
                            <Bowl3D
                                phase={phase}
                                currentRoll={currentRoll}
                                lidProgress={lidProgress}
                                isHost={isHost}
                                isShaking={phase === "SHAKING"}
                                roundNumber={roundNumber}
                                onUpdateLid={updateLid}
                                onReveal={reveal}
                            />
                        </motion.div>

                        {/* Betting Board */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="glass-card rounded-xl p-2 sm:p-3 flex-shrink-0"
                        >
                            <BettingBoard
                                myBets={myBets}
                                totalsByFace={totalsByFace}
                                phase={phase}
                                currentRoll={currentRoll}
                                myPoints={me?.points ?? 0}
                                allPlayerBets={roomState.allPlayerBets || []}
                                currentUserId={auth?.user?.id}
                                onPlaceBet={(face, amount) => {
                                    placeBet(face, amount);
                                    playBet();
                                }}
                            />
                        </motion.div>
                    </div>

                    {/* Right Column - History & Chat */}
                    <div className="flex flex-col gap-2 order-3 min-h-0 overflow-hidden">
                        <div className="flex-shrink-0 max-h-[45%] overflow-y-auto">
                            <HistoryPanel history={history} />
                        </div>
                        <div className="flex-1 min-h-0 overflow-hidden">
                            <ChatBox
                                messages={chat}
                                onSendMessage={sendChat}
                                currentUserId={auth?.user?.id}
                            />
                        </div>
                    </div>
                </div>
            </main>

            {/* Global styles for glass effect */}
            <style>{`
                .glass-card {
                    background: linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.06) 100%);
                    backdrop-filter: blur(24px);
                    -webkit-backdrop-filter: blur(24px);
                    border: 1px solid rgba(255, 255, 255, 0.18);
                    box-shadow: 
                        0 8px 32px rgba(0, 0, 0, 0.15),
                        inset 0 1px 0 rgba(255, 255, 255, 0.12),
                        inset 0 -1px 0 rgba(0, 0, 0, 0.05);
                    transition: border-color 0.3s, box-shadow 0.3s;
                }
                .glass-card:hover {
                    border-color: rgba(255, 255, 255, 0.25);
                    box-shadow: 
                        0 12px 40px rgba(0, 0, 0, 0.2),
                        inset 0 1px 0 rgba(255, 255, 255, 0.15),
                        inset 0 -1px 0 rgba(0, 0, 0, 0.05);
                }
                .glass-card-solid {
                    background: linear-gradient(135deg, rgba(255, 255, 255, 0.97) 0%, rgba(255, 255, 255, 0.92) 100%);
                    backdrop-filter: blur(20px);
                    border: 1px solid rgba(255, 255, 255, 0.5);
                    box-shadow: 
                        0 8px 32px rgba(0, 0, 0, 0.08),
                        inset 0 1px 0 rgba(255, 255, 255, 1);
                }
                
                /* Ambient light pulse behind game area */
                @keyframes ambient-glow {
                    0%, 100% { opacity: 0.3; transform: scale(1); }
                    50% { opacity: 0.5; transform: scale(1.1); }
                }
                .ambient-glow {
                    animation: ambient-glow 4s ease-in-out infinite;
                }
                
                /* Floating particles */
                @keyframes float-up {
                    0% { transform: translateY(100vh) rotate(0deg); opacity: 0; }
                    10% { opacity: 0.6; }
                    90% { opacity: 0.6; }
                    100% { transform: translateY(-10vh) rotate(360deg); opacity: 0; }
                }
                .floating-particle {
                    animation: float-up var(--duration, 15s) linear infinite;
                    animation-delay: var(--delay, 0s);
                }

                /* Shimmer effect for headers */
                @keyframes shimmer {
                    0% { background-position: -200% center; }
                    100% { background-position: 200% center; }
                }
                .text-shimmer {
                    background: linear-gradient(90deg, #fff 0%, #ffd700 25%, #fff 50%, #ffd700 75%, #fff 100%);
                    background-size: 200% auto;
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    animation: shimmer 3s linear infinite;
                }
            `}</style>

            {/* Floating background particles for atmosphere */}
            <div className="fixed inset-0 pointer-events-none z-[1] overflow-hidden">
                {[...Array(8)].map((_, i) => (
                    <div
                        key={i}
                        className="floating-particle absolute w-1 h-1 rounded-full bg-yellow-400/40"
                        style={{
                            left: `${10 + i * 12}%`,
                            '--duration': `${12 + i * 3}s`,
                            '--delay': `${i * 1.5}s`,
                        } as React.CSSProperties}
                    />
                ))}
            </div>
        </div>
    );
}
