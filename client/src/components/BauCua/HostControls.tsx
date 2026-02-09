// client/src/components/BauCua/HostControls.tsx
// Panel điều khiển dành cho Host/Admin - Polished UI

import React from "react";
import { motion } from "framer-motion";
import { BauCuaPhase } from "./types";

interface HostControlsProps {
    phase: BauCuaPhase;
    isHost: boolean;
    readyCount: number;
    totalPlayers: number;
    onStartGame: () => void;
    onLockBets: () => void;
    onShake: () => void;
    onOpenLid: () => void;
    onNewRound: () => void;
    onCancelRoom: () => void;
    onEndRoom: () => void;
    onLeaveRoom: () => void;
}

// Button component with disabled reason
function ControlButton({
    onClick,
    disabled,
    disabledReason,
    variant = "default",
    icon,
    label,
    pulse = false,
}: {
    onClick: () => void;
    disabled: boolean;
    disabledReason?: string;
    variant?: "green" | "orange" | "red" | "yellow" | "purple" | "default";
    icon: string;
    label: string;
    pulse?: boolean;
}) {
    const variantStyles = {
        green: {
            bg: "from-emerald-500 via-green-500 to-teal-500",
            shadow: "shadow-emerald-500/30",
            glow: "group-hover:shadow-emerald-500/40"
        },
        orange: {
            bg: "from-orange-500 via-amber-500 to-yellow-500",
            shadow: "shadow-orange-500/30",
            glow: "group-hover:shadow-orange-500/40"
        },
        red: {
            bg: "from-red-500 via-rose-500 to-pink-500",
            shadow: "shadow-red-500/30",
            glow: "group-hover:shadow-red-500/40"
        },
        yellow: {
            bg: "from-yellow-400 via-amber-400 to-orange-400",
            shadow: "shadow-yellow-500/30",
            glow: "group-hover:shadow-yellow-500/40"
        },
        purple: {
            bg: "from-purple-500 via-violet-500 to-indigo-500",
            shadow: "shadow-purple-500/30",
            glow: "group-hover:shadow-purple-500/40"
        },
        default: {
            bg: "from-gray-400 via-gray-500 to-gray-600",
            shadow: "shadow-gray-400/20",
            glow: ""
        },
    };

    const style = variantStyles[variant];

    return (
        <div className="relative group">
            <motion.button
                whileHover={!disabled ? { scale: 1.02, y: -1 } : undefined}
                whileTap={!disabled ? { scale: 0.97 } : undefined}
                onClick={onClick}
                disabled={disabled}
                className={`
                    w-full py-1.5 px-3 rounded-lg font-bold text-white transition-all duration-300 relative overflow-hidden text-xs
                    ${disabled
                        ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                        : `bg-gradient-to-r ${style.bg} cursor-pointer shadow-md ${style.shadow} hover:shadow-lg ${style.glow}`
                    }
                `}
            >
                {/* Shine effect */}
                {!disabled && (
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent 
                        -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                )}

                {/* Pulse ring */}
                {pulse && !disabled && (
                    <motion.div
                        animate={{ scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="absolute inset-0 rounded-xl border-2 border-white/50"
                    />
                )}

                <span className="relative z-10 flex items-center justify-center gap-2">
                    <motion.span
                        animate={pulse && !disabled ? { rotate: [0, -10, 10, 0] } : undefined}
                        transition={{ repeat: Infinity, duration: 0.5 }}
                    >
                        {icon}
                    </motion.span>
                    <span>{label}</span>
                </span>
            </motion.button>

            {/* Disabled reason tooltip */}
            {disabled && disabledReason && (
                <div className="text-[10px] text-gray-400 text-center mt-1 italic">
                    {disabledReason}
                </div>
            )}
        </div>
    );
}

export function HostControls({
    phase,
    isHost,
    readyCount,
    totalPlayers,
    onStartGame,
    onLockBets,
    onShake,
    onOpenLid,
    onNewRound,
    onCancelRoom,
    onEndRoom,
    onLeaveRoom,
}: HostControlsProps) {
    // Button states based on phase
    const canStart = phase === "WAITING" || phase === "ROUND_END";
    const canLock = phase === "BETTING_OPEN";
    const canShake = phase === "BETTING_LOCKED";
    const canOpenLid = phase === "SHAKING" || phase === "SUSPENSE";
    const canNewRound = phase === "REVEAL" || phase === "ROUND_END";

    // Disabled reasons
    const getStartDisabledReason = () => {
        if (!canStart) return "Đang trong ván chơi";
        if (readyCount < 1) return "Cần ít nhất 1 người sẵn sàng";
        return undefined;
    };

    if (!isHost) {
        return (
            <div className="glass-card rounded-2xl p-2.5"
                style={{ background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)" }}>
                <h3 className="font-bold text-gray-700 mb-1.5 flex items-center gap-2 text-xs">
                    <span>🎮</span> Điều khiển
                </h3>

                <div className="text-center py-2 mb-2">
                    <div className="text-xl mb-0.5 opacity-50">👑</div>
                    <div className="text-gray-500 text-[10px]">Chỉ chủ phòng mới có quyền điều khiển</div>
                </div>

                <button
                    onClick={onLeaveRoom}
                    className="w-full py-1.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 
                        font-semibold rounded-lg transition-all text-xs"
                >
                    🚪 Thoát ra sảnh
                </button>
            </div>
        );
    }

    return (
        <div className="glass-card rounded-2xl p-2.5"
            style={{ background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)" }}>
            <h3 className="font-bold text-gray-700 mb-1.5 flex items-center gap-2 text-xs">
                <span>👑</span> Điều khiển (Host)
            </h3>

            {/* Player ready status */}
            <div className="mb-2 p-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] text-blue-700">Sẵn sàng</span>
                    <span className="font-bold text-blue-800 text-xs">{readyCount}/{totalPlayers}</span>
                </div>
                <div className="mt-1 h-1 bg-blue-100 rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-gradient-to-r from-blue-500 to-indigo-500"
                        initial={{ width: 0 }}
                        animate={{ width: totalPlayers > 0 ? `${(readyCount / totalPlayers) * 100}%` : "0%" }}
                        transition={{ duration: 0.3 }}
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <ControlButton
                    onClick={onStartGame}
                    disabled={!canStart || readyCount < 1}
                    disabledReason={getStartDisabledReason()}
                    variant="green"
                    icon="🎯"
                    label={canStart ? "Bắt đầu trò chơi" : "Đang trong ván..."}
                />

                <ControlButton
                    onClick={onLockBets}
                    disabled={!canLock}
                    disabledReason={!canLock ? "Phải ở phase đặt cược" : undefined}
                    variant="orange"
                    icon="🔒"
                    label="Khóa đặt cược"
                    pulse={canLock}
                />

                <ControlButton
                    onClick={onShake}
                    disabled={!canShake}
                    disabledReason={!canShake ? "Phải khóa cược trước" : undefined}
                    variant="red"
                    icon="🎲"
                    label="Xóc đĩa!"
                />

                <ControlButton
                    onClick={onOpenLid}
                    disabled={!canOpenLid}
                    disabledReason={!canOpenLid ? "Phải xóc trước" : undefined}
                    variant="yellow"
                    icon="🥣"
                    label="MỞ BÁT!"
                    pulse={canOpenLid}
                />

                <ControlButton
                    onClick={onNewRound}
                    disabled={!canNewRound}
                    disabledReason={!canNewRound ? "Chờ kết thúc ván" : undefined}
                    variant="purple"
                    icon="🔄"
                    label="Ván mới"
                />

                <hr className="my-1.5 border-gray-100" />

                {/* End Room + Cancel - side by side */}
                <div className="grid grid-cols-2 gap-1.5">
                    <button
                        onClick={onEndRoom}
                        className="py-1.5 px-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 
                            font-semibold rounded-lg transition-all border border-indigo-100 text-[11px]"
                    >
                        📊 Tổng kết
                    </button>
                    <button
                        onClick={onCancelRoom}
                        className="py-1.5 px-2 bg-red-50 hover:bg-red-100 text-red-600 
                            font-semibold rounded-lg transition-all border border-red-100 text-[11px]"
                    >
                        ❌ Hủy phòng
                    </button>
                </div>

                {/* Leave */}
                <button
                    onClick={onLeaveRoom}
                    className="w-full py-1.5 px-3 bg-gray-50 hover:bg-gray-100 text-gray-600 
                        font-semibold rounded-lg transition-all text-[11px]"
                >
                    🚪 Thoát ra sảnh
                </button>
            </div>
        </div>
    );
}
