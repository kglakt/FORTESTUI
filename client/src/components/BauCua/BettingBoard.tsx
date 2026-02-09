// client/src/components/BauCua/BettingBoard.tsx
// Bảng đặt cược 6 ô với hiệu ứng realtime - Polished UI

import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    BauCuaFace,
    BAUCUA_FACES,
    FACE_EMOJI,
    FACE_NAME,
    FACE_COLOR,
    FACE_COLOR_LIGHT,
    BauCuaBets,
    BauCuaPhase,
} from "./types";

interface BettingBoardProps {
    myBets: BauCuaBets;
    totalsByFace: Record<BauCuaFace, number>;
    phase: BauCuaPhase;
    currentRoll: BauCuaFace[] | null;
    onPlaceBet: (face: BauCuaFace, amount: number) => void;
    disabled?: boolean;
    myPoints?: number;
    allPlayerBets?: Array<{
        userId: string;
        username: string;
        displayName: string | null;
        bets: BauCuaBets;
    }>;
    currentUserId?: string;
}

// Bet amount is fixed at 1 point per bet
const BET_AMOUNT = 1;

export function BettingBoard({
    myBets,
    totalsByFace,
    phase,
    currentRoll,
    onPlaceBet,
    disabled = false,
    myPoints = 0,
    allPlayerBets = [],
    currentUserId,
}: BettingBoardProps) {
    const [lastBetFace, setLastBetFace] = useState<BauCuaFace | null>(null);
    const [betHistory, setBetHistory] = useState<{ face: BauCuaFace; amount: number }[]>([]);
    const [highlightedFaces, setHighlightedFaces] = useState<Set<BauCuaFace>>(new Set());
    const prevTotalsRef = useRef<Record<BauCuaFace, number>>({ ...totalsByFace });

    // Calculate total bets placed
    const totalBetsPlaced = BAUCUA_FACES.reduce((sum, face) => sum + (myBets[face] || 0), 0);

    // Can only bet if phase allows and haven't exceeded points
    const canBet = phase === "BETTING_OPEN" && !disabled;
    const canPlaceMoreBets = totalBetsPlaced < myPoints;

    // Count face appearances in result
    const getFaceCount = useCallback((face: BauCuaFace): number => {
        if (!currentRoll) return 0;
        return currentRoll.filter(f => f === face).length;
    }, [currentRoll]);

    // Check if face is a winner
    const isWinningFace = useCallback((face: BauCuaFace): boolean => {
        return phase === "REVEAL" && getFaceCount(face) > 0;
    }, [phase, getFaceCount]);

    // Handle bet placement (increase)
    const handleBet = (face: BauCuaFace, e?: React.MouseEvent) => {
        // Shift+Click to decrease
        if (e?.shiftKey) {
            handleRemoveBet(face);
            return;
        }
        if (!canBet || !canPlaceMoreBets) return;
        onPlaceBet(face, BET_AMOUNT);
        setLastBetFace(face);
        setBetHistory(prev => [...prev, { face, amount: BET_AMOUNT }]);

        setTimeout(() => {
            if (lastBetFace === face) setLastBetFace(null);
        }, 500);
    };

    // Handle removing bet from a specific face
    const handleRemoveBet = (face: BauCuaFace) => {
        if (!canBet) return;
        const currentBet = myBets[face] || 0;
        if (currentBet <= 0) return;
        onPlaceBet(face, -BET_AMOUNT);
        // Remove last matching entry from history
        const lastIndex = [...betHistory].reverse().findIndex(b => b.face === face);
        if (lastIndex >= 0) {
            const actualIndex = betHistory.length - 1 - lastIndex;
            setBetHistory(prev => prev.filter((_, i) => i !== actualIndex));
        }
    };

    // Clear all bets
    const handleClearAllBets = () => {
        if (!canBet) return;
        BAUCUA_FACES.forEach(face => {
            const bet = myBets[face] || 0;
            if (bet > 0) {
                onPlaceBet(face, -bet);
            }
        });
        setBetHistory([]);
    };

    // Undo last bet (local only - for UX, server doesn't support undo)
    const handleUndoLastBet = () => {
        if (betHistory.length === 0 || !canBet) return;
        const lastBet = betHistory[betHistory.length - 1];
        if (!lastBet) return;
        // Place negative bet to undo
        onPlaceBet(lastBet.face, -lastBet.amount);
        setBetHistory(prev => prev.slice(0, -1));
    };

    // Highlight faces when totals change from others
    useEffect(() => {
        const newHighlighted = new Set<BauCuaFace>();
        for (const face of BAUCUA_FACES) {
            if (totalsByFace[face] > (prevTotalsRef.current[face] || 0)) {
                newHighlighted.add(face);
            }
        }
        if (newHighlighted.size > 0) {
            setHighlightedFaces(newHighlighted);
            setTimeout(() => setHighlightedFaces(new Set()), 800);
        }
        prevTotalsRef.current = { ...totalsByFace };
    }, [totalsByFace]);

    // Reset bet history on new round
    useEffect(() => {
        if (phase === "WAITING") {
            setBetHistory([]);
        }
    }, [phase]);

    return (
        <div className="w-full space-y-3">
            {/* Points display with betting info */}
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <span className="text-xs sm:text-sm font-medium text-white/70">Điểm của bạn:</span>
                    <motion.div
                        animate={canBet ? { scale: [1, 1.05, 1] } : undefined}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className={`
                            px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl font-bold text-base sm:text-lg transition-all
                            ${myPoints >= 6
                                ? "bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-lg shadow-emerald-500/30"
                                : myPoints >= 0
                                    ? "bg-gradient-to-r from-yellow-500 to-amber-500 text-white shadow-lg shadow-yellow-500/30"
                                    : "bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-lg shadow-red-500/30"
                            }
                        `}>
                        💎 {myPoints}
                    </motion.div>
                    {/* Show remaining bets allowed */}
                    {canBet && (
                        <div className={`
                            px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all
                            ${canPlaceMoreBets
                                ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                                : "bg-red-500/20 text-red-300 border border-red-500/30 animate-pulse"
                            }
                        `}>
                            {canPlaceMoreBets
                                ? `Còn ${myPoints - totalBetsPlaced} điểm`
                                : "Hết điểm đặt!"
                            }
                        </div>
                    )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2">
                    {canBet && betHistory.length > 0 && (
                        <motion.button
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            onClick={handleUndoLastBet}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/10 
                                text-white/70 hover:bg-white/20 border border-white/10 transition-all"
                        >
                            ↩ Hoàn tác
                        </motion.button>
                    )}
                    {canBet && totalBetsPlaced > 0 && (
                        <motion.button
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            onClick={handleClearAllBets}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-orange-500/20 
                                text-orange-300 hover:bg-orange-500/30 border border-orange-500/30 transition-all"
                        >
                            🔄 Đặt lại
                        </motion.button>
                    )}
                </div>
            </div>

            {/* Betting grid - 2x3 responsive */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {BAUCUA_FACES.map(face => {
                    const myBet = myBets[face];
                    const total = totalsByFace[face];
                    const isWinner = isWinningFace(face);
                    const winCount = getFaceCount(face);
                    const isLastBet = lastBetFace === face;
                    const isHighlighted = highlightedFaces.has(face);
                    const canBetOnFace = canBet && canPlaceMoreBets;
                    const canRemoveBet = canBet && myBet > 0;

                    return (
                        <div key={face} className="relative">
                            {/* Minus button to remove bet */}
                            {canRemoveBet && (
                                <motion.button
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveBet(face);
                                    }}
                                    className="absolute -top-1.5 -left-1.5 z-20 w-6 h-6 sm:w-7 sm:h-7 rounded-full 
                                        bg-red-500 hover:bg-red-600 text-white font-bold text-base
                                        flex items-center justify-center shadow-lg transition-all
                                        hover:scale-110 active:scale-90"
                                    title="Giảm 1 điểm (hoặc Shift+Click vào ô)"
                                >
                                    −
                                </motion.button>
                            )}

                            <motion.button
                                onClick={(e) => handleBet(face, e)}
                                disabled={!canBetOnFace && !canRemoveBet}
                                className={`
                                    w-full relative p-2.5 sm:p-4 rounded-2xl border-2 transition-all duration-300
                                    bg-gradient-to-br ${FACE_COLOR_LIGHT[face]}
                                    ${canBetOnFace
                                        ? "cursor-pointer hover:scale-[1.03] hover:-translate-y-1 active:scale-[0.97]"
                                        : canRemoveBet
                                            ? "cursor-pointer opacity-90"
                                            : "cursor-not-allowed opacity-75"
                                    }
                                    ${isWinner
                                        ? "ring-4 ring-yellow-400 ring-offset-2 ring-offset-transparent border-yellow-400 scale-[1.02]"
                                        : myBet > 0
                                            ? "border-blue-400/60 shadow-lg shadow-blue-500/20"
                                            : "border-white/30 hover:border-white/50"
                                    }
                                    ${isHighlighted && !isLastBet ? "ring-2 ring-white/50" : ""}
                                `}
                                style={{
                                    boxShadow: canBetOnFace
                                        ? `0 4px 20px ${FACE_COLOR[face]}30, inset 0 1px 0 rgba(255,255,255,0.3)`
                                        : undefined
                                }}
                                whileHover={canBetOnFace ? {
                                    boxShadow: `0 8px 30px ${FACE_COLOR[face]}50, inset 0 1px 0 rgba(255,255,255,0.5)`
                                } : undefined}
                                whileTap={canBetOnFace ? { scale: 0.97 } : undefined}
                                animate={isWinner ? {
                                    scale: [1, 1.05, 1],
                                    boxShadow: [
                                        `0 0 0 0 rgba(250, 204, 21, 0)`,
                                        `0 0 40px 20px rgba(250, 204, 21, 0.5)`,
                                        `0 0 0 0 rgba(250, 204, 21, 0)`
                                    ]
                                } : (myBet > 0 ? {
                                    boxShadow: [
                                        `0 4px 20px ${FACE_COLOR[face]}30`,
                                        `0 4px 25px ${FACE_COLOR[face]}50`,
                                        `0 4px 20px ${FACE_COLOR[face]}30`
                                    ]
                                } : undefined)}
                                transition={{
                                    repeat: isWinner || myBet > 0 ? Infinity : 0,
                                    duration: isWinner ? 1.2 : 2
                                }}
                            >
                                {/* Total badge - Top right corner */}
                                <div className={`
                                absolute -top-1.5 -right-1.5 min-w-[28px] px-1.5 py-0.5 rounded-full 
                                text-[10px] font-bold shadow-md z-10
                                ${total > 0
                                        ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white"
                                        : "bg-gray-200 text-gray-400"
                                    }
                            `}>
                                    {total > 0 ? total.toLocaleString() : "0"}
                                </div>

                                {/* Win multiplier badge */}
                                <AnimatePresence>
                                    {isWinner && winCount > 0 && (
                                        <motion.div
                                            initial={{ scale: 0, rotate: -180 }}
                                            animate={{ scale: 1, rotate: 0 }}
                                            exit={{ scale: 0 }}
                                            className="absolute -top-1.5 -left-1.5 w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 
                                            rounded-full flex items-center justify-center text-white font-black text-sm shadow-lg z-10"
                                        >
                                            x{winCount}
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Face icon */}
                                <motion.div
                                    className="text-3xl sm:text-4xl mb-0 drop-shadow-md select-none"
                                    animate={isWinner ? {
                                        scale: [1, 1.2, 1],
                                        rotate: [0, -8, 8, 0]
                                    } : canBetOnFace ? {
                                        scale: [1, 1.02, 1]
                                    } : undefined}
                                    transition={{ repeat: isWinner || canBetOnFace ? Infinity : 0, duration: isWinner ? 0.8 : 3 }}
                                >
                                    {FACE_EMOJI[face]}
                                </motion.div>

                                {/* Face name */}
                                <div className="font-bold text-gray-800 text-xs sm:text-sm tracking-wide">{FACE_NAME[face]}</div>

                                {/* My bet - compact */}
                                <div className={`
                                mt-1 px-2 py-0.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all
                                ${myBet > 0
                                        ? "bg-blue-500 text-white shadow-sm"
                                        : "bg-white/50 text-gray-500"
                                    }
                            `}>
                                    Bạn: {myBet > 0 ? myBet.toLocaleString() : "-"}
                                </div>

                                {/* Other players' bets on this face */}
                                {(() => {
                                    const otherBets = allPlayerBets
                                        .filter(p => p.userId !== currentUserId && (p.bets[face] || 0) > 0)
                                        .map(p => ({
                                            name: p.displayName || p.username,
                                            amount: p.bets[face],
                                        }));
                                    if (otherBets.length === 0) return null;
                                    return (
                                        <div className="mt-0.5 flex flex-wrap items-center justify-center gap-0.5 max-w-full">
                                            {otherBets.slice(0, 4).map((b, i) => (
                                                <span
                                                    key={i}
                                                    className="inline-flex items-center gap-0.5 px-1 py-px rounded bg-purple-500/20 text-purple-700 text-[9px] font-semibold leading-tight"
                                                    title={`${b.name}: ${b.amount}`}
                                                >
                                                    <span className="w-3 h-3 rounded-full bg-purple-500 text-white text-[7px] flex items-center justify-center font-bold flex-shrink-0">
                                                        {b.name.charAt(0).toUpperCase()}
                                                    </span>
                                                    {b.amount}
                                                </span>
                                            ))}
                                            {otherBets.length > 4 && (
                                                <span className="text-[8px] text-purple-500 font-bold">
                                                    +{otherBets.length - 4}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })()}

                                {/* Bet animation overlay */}
                                <AnimatePresence>
                                    {isLastBet && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 1.2 }}
                                            className="absolute inset-0 flex items-center justify-center 
                                            bg-green-500/30 rounded-2xl backdrop-blur-sm"
                                        >
                                            <span className="text-3xl font-black text-green-600 drop-shadow-lg">
                                                +{BET_AMOUNT}
                                            </span>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.button>
                        </div>
                    );
                })}
            </div>

            {/* Phase status message */}
            <div className="text-center">
                {!canBet && phase !== "REVEAL" && (
                    <span className="inline-block px-3 py-1 rounded-lg bg-white/10 text-white/70 text-[11px]">
                        {phase === "WAITING" && "⏳ Chờ chủ phòng bắt đầu ván"}
                        {phase === "BETTING_LOCKED" && "🔒 Đã khóa cược - Chờ xóc"}
                        {phase === "SHAKING" && "🎲 Đang xóc..."}
                        {phase === "SUSPENSE" && "😮 Sắp mở..."}
                        {phase === "ROUND_END" && "🏁 Ván kết thúc"}
                    </span>
                )}
                {phase === "BETTING_OPEN" && canBet && (
                    <span className="inline-block px-3 py-1 rounded-lg bg-green-500/20 text-green-300 text-[11px] font-medium">
                        💰 Bấm vào ô để đặt cược
                    </span>
                )}
            </div>
        </div>
    );
}
