// client/src/components/BauCua/PhaseProgress.tsx
// Phase stepper showing game progression - Enhanced dramatic version

import React from "react";
import { motion } from "framer-motion";
import { BauCuaPhase } from "./types";

interface PhaseProgressProps {
    currentPhase: BauCuaPhase;
}

const PHASES: { key: BauCuaPhase; label: string; icon: string }[] = [
    { key: "WAITING", label: "Chờ", icon: "⏳" },
    { key: "BETTING_OPEN", label: "Đặt cược", icon: "💰" },
    { key: "BETTING_LOCKED", label: "Khóa", icon: "🔒" },
    { key: "SHAKING", label: "Xóc", icon: "🎲" },
    { key: "SUSPENSE", label: "Hồi hộp", icon: "😮" },
    { key: "REVEAL", label: "Kết quả", icon: "✨" },
    { key: "ROUND_END", label: "Xong", icon: "🏁" },
];

export function PhaseProgress({ currentPhase }: PhaseProgressProps) {
    const currentIndex = PHASES.findIndex(p => p.key === currentPhase);

    return (
        <div className="flex items-center justify-between gap-0.5 sm:gap-1 px-1 sm:px-2">
            {PHASES.map((phase, idx) => {
                const isActive = idx === currentIndex;
                const isPast = idx < currentIndex;
                const isFuture = idx > currentIndex;

                return (
                    <React.Fragment key={phase.key}>
                        <motion.div
                            initial={false}
                            animate={{
                                scale: isActive ? 1.15 : 1,
                                opacity: isFuture ? 0.35 : 1,
                            }}
                            className="flex flex-col items-center relative"
                        >
                            {/* Glow ring for active */}
                            {isActive && (
                                <motion.div
                                    animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                                    transition={{ repeat: Infinity, duration: 1.5 }}
                                    className="absolute -top-0.5 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-yellow-400/40 blur-sm"
                                />
                            )}
                            <div
                                className={`
                                    relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs sm:text-sm
                                    transition-all duration-300
                                    ${isActive
                                        ? "bg-gradient-to-br from-yellow-300 to-amber-500 text-yellow-900 shadow-lg shadow-yellow-400/60 ring-2 ring-yellow-200/80"
                                        : isPast
                                            ? "bg-gradient-to-br from-green-400 to-emerald-600 text-white shadow-md shadow-green-500/30"
                                            : "bg-white/15 text-white/50"
                                    }
                                `}
                            >
                                {isPast ? "✓" : phase.icon}
                            </div>
                            <span className={`
                                text-[9px] sm:text-[10px] mt-1 font-semibold whitespace-nowrap tracking-wide
                                ${isActive ? "text-yellow-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                                    : isPast ? "text-green-300" : "text-white/30"}
                            `}>
                                {phase.label}
                            </span>
                        </motion.div>

                        {idx < PHASES.length - 1 && (
                            <div className="flex-1 relative h-1 rounded-full overflow-hidden bg-white/10 mx-0.5">
                                <motion.div
                                    className={`absolute inset-y-0 left-0 rounded-full ${idx < currentIndex
                                            ? "bg-gradient-to-r from-green-400 to-emerald-400"
                                            : idx === currentIndex
                                                ? "bg-gradient-to-r from-yellow-400 to-amber-400"
                                                : ""
                                        }`}
                                    initial={{ width: "0%" }}
                                    animate={{
                                        width: idx < currentIndex ? "100%" : idx === currentIndex ? "50%" : "0%"
                                    }}
                                    transition={{ duration: 0.5, ease: "easeOut" }}
                                />
                            </div>
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
}
