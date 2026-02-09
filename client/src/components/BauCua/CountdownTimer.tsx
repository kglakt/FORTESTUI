// client/src/components/BauCua/CountdownTimer.tsx
// Countdown với hiệu ứng hồi hộp

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface CountdownTimerProps {
    endTime: number | null; // Unix timestamp ms
    label?: string;
    onExpired?: () => void;
}

export function CountdownTimer({ endTime, label = "Thời gian còn", onExpired }: CountdownTimerProps) {
    const [remaining, setRemaining] = useState<number>(0);
    const [isUrgent, setIsUrgent] = useState(false);
    const frameRef = useRef<number>();
    const expiredRef = useRef(false);

    useEffect(() => {
        if (!endTime) {
            setRemaining(0);
            return;
        }

        expiredRef.current = false;

        const updateTimer = () => {
            const now = Date.now();
            const diff = Math.max(0, endTime - now);
            setRemaining(diff);
            setIsUrgent(diff <= 5000 && diff > 0);

            if (diff <= 0 && !expiredRef.current) {
                expiredRef.current = true;
                onExpired?.();
            }

            if (diff > 0) {
                frameRef.current = requestAnimationFrame(updateTimer);
            }
        };

        updateTimer();

        return () => {
            if (frameRef.current) {
                cancelAnimationFrame(frameRef.current);
            }
        };
    }, [endTime, onExpired]);

    if (!endTime || remaining <= 0) {
        return null;
    }

    const seconds = Math.ceil(remaining / 1000);
    const progress = endTime ? remaining / 30000 : 0; // Assume 30s max

    return (
        <motion.div
            animate={isUrgent ? {
                scale: [1, 1.03, 1],
                transition: { repeat: Infinity, duration: 0.4 }
            } : undefined}
            className={`
                relative p-3 sm:p-4 rounded-xl text-center overflow-hidden
                ${isUrgent
                    ? "bg-gradient-to-r from-red-600 via-rose-500 to-orange-500 text-white shadow-xl shadow-red-500/40"
                    : "bg-gradient-to-r from-blue-500 via-cyan-500 to-teal-500 text-white shadow-lg shadow-blue-500/20"
                }
            `}
        >
            {/* Progress bar background */}
            <div
                className={`absolute bottom-0 left-0 h-1.5 transition-all duration-100 rounded-full ${isUrgent ? "bg-white/50" : "bg-white/30"
                    }`}
                style={{ width: `${progress * 100}%` }}
            />

            {/* Label */}
            <div className="text-xs sm:text-sm font-medium opacity-80 mb-0.5">{label}</div>

            {/* Timer */}
            <div className={`
                text-3xl sm:text-4xl font-black tabular-nums
                ${isUrgent ? "text-glow-white" : ""}
            `}>
                {seconds}s
            </div>

            {/* Urgent warning */}
            <AnimatePresence>
                {isUrgent && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-sm mt-1 font-semibold"
                    >
                        ⚡ Nhanh lên!
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Pulse rings for urgent */}
            {isUrgent && (
                <>
                    <div className="absolute inset-0 rounded-xl border-2 border-white/50 animate-ping" />
                    <div className="absolute inset-2 rounded-lg border border-white/30 animate-pulse" />
                </>
            )}
        </motion.div>
    );
}
