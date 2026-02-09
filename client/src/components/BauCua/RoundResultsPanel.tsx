// client/src/components/BauCua/RoundResultsPanel.tsx
// Panel hiển thị kết quả ván cho admin/host - chi tiết cược + thắng/thua từng người

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    BauCuaFace,
    BAUCUA_FACES,
    FACE_EMOJI,
    FACE_NAME,
    BauCuaBets,
} from "./types";

interface PlayerResult {
    userId: string;
    username: string;
    displayName: string | null;
    betCount: number;
    hitCount: number;
    roundPoints: number;
}

interface PlayerBetInfo {
    userId: string;
    username: string;
    displayName: string | null;
    bets: BauCuaBets;
}

interface RoundResultsPanelProps {
    show: boolean;
    playerResults: PlayerResult[];
    allPlayerBets: PlayerBetInfo[];
    currentRoll: BauCuaFace[] | null;
    roundNumber: number;
    onClose: () => void;
}

export function RoundResultsPanel({
    show,
    playerResults,
    allPlayerBets,
    currentRoll,
    roundNumber,
    onClose,
}: RoundResultsPanelProps) {
    if (!show || playerResults.length === 0) return null;

    // Build face count from current roll
    const faceCount: Record<BauCuaFace, number> = {
        BAU: 0, CUA: 0, TOM: 0, CA: 0, GA: 0, NAI: 0,
    };
    if (currentRoll) {
        currentRoll.forEach(f => faceCount[f]++);
    }

    // Merge playerResults with allPlayerBets for per-face detail
    const mergedResults = playerResults.map(pr => {
        const betInfo = allPlayerBets.find(b => b.userId === pr.userId);
        return {
            ...pr,
            bets: betInfo?.bets || { BAU: 0, CUA: 0, TOM: 0, CA: 0, GA: 0, NAI: 0 },
        };
    });

    // Sort: winners first (roundPoints desc), then losers
    mergedResults.sort((a, b) => b.roundPoints - a.roundPoints);

    const totalWinners = mergedResults.filter(p => p.roundPoints > 0).length;
    const totalLosers = mergedResults.filter(p => p.roundPoints < 0).length;

    return (
        <AnimatePresence>
            {show && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className="w-full max-w-lg max-h-[80vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl 
                            rounded-2xl border border-white/20 shadow-2xl overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="px-4 py-3 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-b border-white/10">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                                        📊 Kết quả ván {roundNumber}
                                    </h2>
                                    <div className="flex items-center gap-2 mt-1">
                                        {currentRoll?.map((face, i) => (
                                            <span key={i} className="text-lg">{FACE_EMOJI[face]}</span>
                                        ))}
                                        <span className="text-xs text-white/60 ml-1">
                                            🏆 {totalWinners} thắng · 💔 {totalLosers} thua
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-all"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        {/* Player Results List */}
                        <div className="overflow-y-auto max-h-[60vh] p-3 space-y-2">
                            {mergedResults.map((player, idx) => {
                                const isWinner = player.roundPoints > 0;
                                const isLoser = player.roundPoints < 0;
                                const noBets = player.betCount === 0;

                                return (
                                    <motion.div
                                        key={player.userId}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        className={`rounded-xl p-3 border transition-all ${
                                            isWinner
                                                ? "bg-green-500/10 border-green-500/30"
                                                : isLoser
                                                ? "bg-red-500/10 border-red-500/30"
                                                : "bg-white/5 border-white/10"
                                        }`}
                                    >
                                        {/* Player name + result */}
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                                    isWinner ? "bg-green-500 text-white" :
                                                    isLoser ? "bg-red-500 text-white" :
                                                    "bg-gray-600 text-gray-300"
                                                }`}>
                                                    {(player.displayName || player.username).charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <span className="text-sm font-bold text-white">
                                                        {player.displayName || player.username}
                                                    </span>
                                                    {noBets && (
                                                        <span className="ml-2 text-[10px] text-white/40 italic">
                                                            không cược
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className={`text-sm font-black px-2 py-0.5 rounded-lg ${
                                                isWinner
                                                    ? "bg-green-500/20 text-green-400"
                                                    : isLoser
                                                    ? "bg-red-500/20 text-red-400"
                                                    : "bg-white/10 text-white/50"
                                            }`}>
                                                {player.roundPoints > 0 ? "+" : ""}{player.roundPoints}
                                            </div>
                                        </div>

                                        {/* Per-face bets breakdown */}
                                        {!noBets && (
                                            <div className="flex flex-wrap gap-1">
                                                {BAUCUA_FACES.map(face => {
                                                    const bet = player.bets[face] || 0;
                                                    if (bet === 0) return null;
                                                    const matched = faceCount[face] > 0;
                                                    const matchCount = faceCount[face];
                                                    return (
                                                        <div
                                                            key={face}
                                                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold border ${
                                                                matched
                                                                    ? "bg-green-500/20 border-green-500/40 text-green-300"
                                                                    : "bg-red-500/15 border-red-500/30 text-red-300"
                                                            }`}
                                                        >
                                                            <span>{FACE_EMOJI[face]}</span>
                                                            <span>{bet}</span>
                                                            {matched && (
                                                                <span className="text-green-400 font-black">
                                                                    ×{matchCount}
                                                                </span>
                                                            )}
                                                            {!matched && (
                                                                <span className="text-red-400">✗</span>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>

                        {/* Footer */}
                        <div className="px-4 py-2.5 border-t border-white/10 bg-white/5">
                            <button
                                onClick={onClose}
                                className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-all"
                            >
                                Đóng
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
