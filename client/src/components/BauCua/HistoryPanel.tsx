// client/src/components/BauCua/HistoryPanel.tsx
// Lịch sử các ván đã chơi - Polished UI

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { BauCuaRound, BauCuaFace } from "./types";
import { FACE_EMOJI, FACE_NAME } from "./types";

interface HistoryPanelProps {
    history: BauCuaRound[];
    maxDisplay?: number;
}

export function HistoryPanel({ history, maxDisplay = 10 }: HistoryPanelProps) {
    const displayHistory = history.slice(-maxDisplay).reverse();

    // Calculate face statistics
    const faceStats: Record<BauCuaFace, number> = {
        BAU: 0,
        CUA: 0,
        TOM: 0,
        CA: 0,
        GA: 0,
        NAI: 0,
    };

    for (const round of displayHistory) {
        for (const face of round.result) {
            faceStats[face]++;
        }
    }

    const totalRolls = displayHistory.length * 3;

    return (
        <div className="glass-card rounded-2xl p-2.5 shadow-lg flex flex-col"
            style={{ background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)" }}>
            <h3 className="font-bold text-gray-700 mb-1.5 flex items-center justify-between text-xs flex-shrink-0">
                <span className="flex items-center gap-2">
                    <span>📜</span> Lịch sử
                </span>
                <span className="text-[10px] font-normal text-gray-400">
                    {displayHistory.length} ván
                </span>
            </h3>

            {displayHistory.length === 0 ? (
                <div className="text-center py-3">
                    <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="text-2xl mb-1 opacity-30"
                    >
                        🎲
                    </motion.div>
                    <div className="text-gray-400 text-xs">Chưa có lịch sử</div>
                </div>
            ) : (
                <>
                    {/* Recent rounds as list */}
                    <div className="space-y-1.5 max-h-[140px] overflow-y-auto custom-scrollbar mb-2 pr-1">
                        <AnimatePresence initial={false}>
                            {displayHistory.map((round, idx) => {
                                const isNewest = idx === 0;
                                return (
                                    <motion.div
                                        key={round.roundNumber}
                                        initial={{ opacity: 0, x: -30, scale: 0.9 }}
                                        animate={{ opacity: 1, x: 0, scale: 1 }}
                                        exit={{ opacity: 0, x: 30, scale: 0.9 }}
                                        transition={{
                                            duration: 0.3,
                                            delay: idx * 0.05,
                                            type: "spring",
                                            stiffness: 300
                                        }}
                                        className={`
                                            flex items-center gap-1.5 p-1.5 rounded-lg transition-all
                                            ${isNewest
                                                ? "bg-gradient-to-r from-yellow-50 via-orange-50 to-amber-50 border-2 border-yellow-300 shadow-md shadow-yellow-200/50"
                                                : "bg-gray-50 hover:bg-gray-100 border border-transparent hover:border-gray-200"
                                            }
                                        `}
                                    >
                                        {/* Round number */}
                                        <motion.div
                                            animate={isNewest ? { scale: [1, 1.1, 1] } : undefined}
                                            transition={{ repeat: isNewest ? Infinity : 0, duration: 2 }}
                                            className={`
                                                w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold
                                                ${isNewest
                                                    ? "bg-gradient-to-br from-yellow-400 to-orange-400 text-white shadow-sm"
                                                    : "bg-gray-200 text-gray-600"
                                                }
                                            `}
                                        >
                                            {round.roundNumber}
                                        </motion.div>

                                        {/* Result dice */}
                                        <div className="flex gap-1.5 flex-1">
                                            {round.result.map((face, faceIdx) => (
                                                <motion.div
                                                    key={faceIdx}
                                                    initial={isNewest ? { scale: 0, rotate: -180, y: -20 } : false}
                                                    animate={{ scale: 1, rotate: 0, y: 0 }}
                                                    transition={{
                                                        delay: isNewest ? 0.2 + faceIdx * 0.1 : 0,
                                                        type: "spring",
                                                        stiffness: 400
                                                    }}
                                                    whileHover={{ scale: 1.1, y: -2 }}
                                                    className={`
                                                        w-7 h-7 rounded-lg flex items-center justify-center text-base cursor-default
                                                        ${isNewest
                                                            ? "bg-white shadow-lg border-2 border-white"
                                                            : "bg-white/80 shadow-sm border border-gray-100"
                                                        }
                                                    `}
                                                    style={isNewest ? {
                                                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
                                                    } : undefined}
                                                    title={FACE_NAME[face]}
                                                >
                                                    {FACE_EMOJI[face]}
                                                </motion.div>
                                            ))}
                                        </div>

                                        {/* Time */}
                                        <div className="text-[10px] text-gray-400 whitespace-nowrap">
                                            {new Date(round.timestamp).toLocaleTimeString("vi-VN", {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>

                    {/* Statistics */}
                    <div className="border-t border-gray-100 pt-2">
                        <h4 className="text-[10px] font-semibold text-gray-500 mb-1.5 uppercase tracking-wider">
                            Thống kê
                        </h4>
                        <div className="grid grid-cols-6 gap-1">
                            {(Object.keys(faceStats) as BauCuaFace[]).map(face => {
                                const count = faceStats[face];
                                const percentage = totalRolls > 0 ? Math.round((count / totalRolls) * 100) : 0;

                                return (
                                    <motion.div
                                        key={face}
                                        whileHover={{ scale: 1.05, y: -1 }}
                                        className="text-center p-1 rounded-lg bg-gradient-to-b from-gray-50 to-gray-100 
                                            hover:from-white hover:to-gray-50 transition-all cursor-default
                                            border border-transparent hover:border-gray-200"
                                    >
                                        <div className="text-sm">{FACE_EMOJI[face]}</div>
                                        <div className="text-[11px] font-bold text-gray-700">{count}</div>
                                        <div className="text-[9px] text-gray-400">{percentage}%</div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
