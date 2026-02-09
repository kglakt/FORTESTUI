// client/src/components/BauCua/PlayersList.tsx
// Danh sách người chơi với trạng thái sẵn sàng - Polished UI

import React, { useState, useCallback } from "react";
import { motion } from "framer-motion";
import type { BauCuaPlayerView, BauCuaPhase } from "./types";
import { getAvatarType } from "../../lib/utils";

interface PlayersListProps {
    players: BauCuaPlayerView[];
    currentUserId?: string;
    isHost: boolean;
    onSetReady?: (ready: boolean) => void;
    myReady?: boolean;
    phase?: BauCuaPhase;
    onAddPoints?: (targetUserId: string, amount: number) => void;
    onTransferHost?: (newHostUserId: string) => void;
}

export function PlayersList({
    players,
    currentUserId,
    isHost,
    onSetReady,
    myReady = false,
    phase = "WAITING",
    onAddPoints,
    onTransferHost,
}: PlayersListProps) {
    const [addingPointsFor, setAddingPointsFor] = useState<string | null>(null);
    const [pointAmount, setPointAmount] = useState<string>("10");
    const [showDepositModal, setShowDepositModal] = useState<boolean>(false);
    const [brokenAvatars, setBrokenAvatars] = useState<Set<string>>(new Set());

    const handleAvatarError = useCallback((userId: string) => {
        setBrokenAvatars(prev => new Set(prev).add(userId));
    }, []);

    // Tìm thông tin người chơi hiện tại
    const currentPlayer = players.find(p => p.userId === currentUserId);
    const currentUsername = currentPlayer?.username || "TenTaiKhoan";

    const sortedPlayers = [...players].sort((a, b) => {
        // Host first, then ready players, then by name
        if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
        if (a.isReady !== b.isReady) return a.isReady ? -1 : 1;
        return (a.displayName || a.username).localeCompare(b.displayName || b.username);
    });

    const readyCount = players.filter(p => p.isReady).length;
    const canChangeReady = phase === "WAITING" || phase === "ROUND_END";

    return (
        <div className="glass-card rounded-2xl p-2.5 flex flex-col"
            style={{ background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)" }}>
            <h3 className="font-bold text-gray-700 mb-1.5 flex items-center justify-between text-xs flex-shrink-0">
                <span className="flex items-center gap-2">
                    <span>👥</span> Người chơi
                    <span className="text-[10px] font-normal text-gray-400">({players.length})</span>
                </span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-600">
                    {readyCount} sẵn sàng
                </span>
            </h3>

            {/* Ready button for non-host players */}
            {!isHost && onSetReady && canChangeReady && (
                <div className="mb-2 space-y-1.5">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onSetReady(!myReady)}
                        className={`
                            w-full py-2 px-3 rounded-lg font-bold transition-all text-xs
                            ${myReady
                                ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-md shadow-green-500/30"
                                : "bg-gradient-to-r from-yellow-400 to-orange-400 text-yellow-900 shadow-md shadow-yellow-500/30 animate-pulse"
                            }
                        `}
                    >
                        {myReady ? "✅ Sẵn sàng!" : "👆 SẴN SÀNG"}
                    </motion.button>

                    {/* Deposit button */}
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowDepositModal(true)}
                        className="w-full py-1.5 px-3 rounded-lg font-bold bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md shadow-purple-500/30 transition-all text-xs"
                    >
                        💰 NẠP ĐIỂM
                    </motion.button>
                </div>
            )}

            {/* Deposit Modal */}
            {showDepositModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
                    onClick={() => setShowDepositModal(false)}>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
                        <div className="text-center">
                            <h2 className="text-2xl font-bold text-gray-800 mb-2">💰 Nạp Điểm</h2>
                            <p className="text-sm text-gray-600 mb-4">Quét QR để chuyển khoản</p>

                            {/* QR Code */}
                            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 mb-4">
                                <img
                                    src="/deposit/bank-qr-deposit.png"
                                    alt="QR Code Nạp Tiền"
                                    className="w-full max-w-sm mx-auto rounded-lg shadow-lg"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Crect fill='%23f3f4f6' width='300' height='300'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='monospace' font-size='20' fill='%239ca3af'%3EQR Code%3C/text%3E%3C/svg%3E";
                                    }}
                                />
                            </div>

                            {/* Instructions */}
                            <div className="bg-blue-50 rounded-lg p-4 mb-4 text-left">
                                <h3 className="font-bold text-blue-900 mb-2">📝 Hướng dẫn:</h3>
                                <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                                    <li>Mở app ngân hàng và quét QR code</li>
                                    <li>Nhập số tiền cần nạp (1 điểm = 1,000đ)</li>
                                    <li><strong>Nội dung CK:</strong> <span className="font-mono bg-white px-2 py-0.5 rounded">{currentUsername}</span></li>
                                    <li>Hoàn tất chuyển khoản</li>
                                    <li>Host sẽ cộng điểm cho bạn sau khi xác nhận</li>
                                </ol>
                            </div>

                            {/* Info */}
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 text-sm text-yellow-800">
                                <p className="font-medium">⚠️ Lưu ý quan trọng:</p>
                                <p>Ghi đúng nội dung CK là <strong className="font-mono bg-white px-1 rounded">{currentUsername}</strong> để Host xác nhận nhanh chóng!</p>
                            </div>

                            {/* Close button */}
                            <button
                                onClick={() => setShowDepositModal(false)}
                                className="w-full py-3 px-4 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold transition"
                            >
                                Đóng
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}

            {/* Player list */}
            <div className="space-y-1 flex-1 overflow-y-auto custom-scrollbar">
                {sortedPlayers.length === 0 ? (
                    <div className="text-center text-gray-400 py-4">
                        Chưa có người chơi
                    </div>
                ) : (
                    sortedPlayers.map(player => {
                        const isMe = player.userId === currentUserId;
                        return (
                            <motion.div
                                key={player.userId}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className={`
                                    flex items-center gap-2 p-1.5 rounded-md transition-colors
                                    ${isMe ? "bg-blue-50 border border-blue-200" : "bg-gray-50"}
                                    ${!player.isConnected ? "opacity-50" : ""}
                                `}
                            >
                                {/* Avatar */}
                                <div className="relative flex-shrink-0">
                                    {(() => {
                                        const avatarType = getAvatarType(player.avatar);
                                        if (avatarType === "image" && !brokenAvatars.has(player.userId)) {
                                            return (
                                                <img
                                                    src={player.avatar!}
                                                    alt={player.displayName || player.username}
                                                    className="w-8 h-8 rounded-full object-cover border-2 border-white shadow"
                                                    onError={() => handleAvatarError(player.userId)}
                                                />
                                            );
                                        }
                                        if (avatarType === "emoji") {
                                            return (
                                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-lg shadow border-2 border-white">
                                                    {player.avatar}
                                                </div>
                                            );
                                        }
                                        return (
                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white text-xs font-bold border-2 border-white">
                                                {(player.displayName || player.username).charAt(0).toUpperCase()}
                                            </div>
                                        );
                                    })()}

                                    {/* Host badge */}
                                    {player.isHost && (
                                        <div className="absolute -top-1 -right-1 text-[10px]">👑</div>
                                    )}

                                    {/* Connection status */}
                                    <div className={`
                                        absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white
                                        ${player.isConnected ? "bg-green-500" : "bg-gray-400"}
                                    `} />
                                </div>

                                {/* Name */}
                                <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-800 truncate flex items-center gap-1 text-xs">
                                        {player.displayName || player.username}
                                        {isMe && <span className="text-[10px] text-blue-500">(Bạn)</span>}
                                    </div>
                                    <div className="text-[10px] text-gray-500 flex items-center gap-1.5">
                                        @{player.username}
                                        {/* Hiển thị điểm */}
                                        <span className={`font-bold ${player.points > 0 ? 'text-green-600' : player.points < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                                            {player.points} đ
                                        </span>
                                        {player.roundPoints !== 0 && (
                                            <span className={`text-xs ${player.roundPoints > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                ({player.roundPoints > 0 ? '+' : ''}{player.roundPoints})
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Host controls: Add points button */}
                                {isHost && !player.isHost && onAddPoints && (
                                    <div className="flex flex-col gap-1">
                                        {addingPointsFor === player.userId ? (
                                            <div className="flex items-center gap-1">
                                                <input
                                                    type="number"
                                                    value={pointAmount}
                                                    onChange={(e) => setPointAmount(e.target.value)}
                                                    min="1"
                                                    max="1000"
                                                    className="w-16 px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    placeholder="Số điểm"
                                                />
                                                <button
                                                    onClick={() => {
                                                        const amount = parseInt(pointAmount) || 0;
                                                        if (amount > 0 && amount <= 1000) {
                                                            onAddPoints(player.userId, amount);
                                                            setAddingPointsFor(null);
                                                            setPointAmount("10");
                                                        }
                                                    }}
                                                    className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600 transition"
                                                >
                                                    ✓
                                                </button>
                                                <button
                                                    onClick={() => setAddingPointsFor(null)}
                                                    className="px-2 py-1 text-xs bg-gray-400 text-white rounded hover:bg-gray-500 transition"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={() => setAddingPointsFor(player.userId)}
                                                    className="px-3 py-1 text-xs bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-full hover:shadow-lg transition font-bold"
                                                    title="Cộng điểm"
                                                >
                                                    💰 +
                                                </button>
                                                {/* Transfer host button */}
                                                {onTransferHost && (
                                                    <button
                                                        onClick={() => {
                                                            const confirmMsg = `Bạn có chắc muốn chuyển quyền HOST cho ${player.displayName || player.username}?\n\nSau khi chuyển, bạn sẽ mất toàn bộ quyền HOST.`;
                                                            if (window.confirm(confirmMsg)) {
                                                                onTransferHost(player.userId);
                                                            }
                                                        }}
                                                        className="px-3 py-1 text-xs bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-full hover:shadow-lg transition font-bold"
                                                        title="Chuyển quyền host"
                                                    >
                                                        👑 Chuyển
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                )}

                                {/* Ready status */}
                                <div className={`
                                    px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0
                                    ${player.isHost
                                        ? "bg-yellow-100 text-yellow-800 border border-yellow-300"
                                        : player.isReady
                                            ? "bg-green-100 text-green-700 border border-green-300"
                                            : "bg-red-100 text-red-600 border border-red-200 animate-pulse"
                                    }
                                `}>
                                    {player.isHost ? "👑" : player.isReady ? "✅" : "⏳"}
                                </div>
                            </motion.div>
                        );
                    })
                )}
            </div>

            {/* Empty state hint */}
            {players.length === 1 && (
                <div className="mt-2 p-2 bg-yellow-50 rounded-md text-[10px] text-yellow-700 text-center">
                    💡 Chia sẻ mã phòng để mời bạn bè!
                </div>
            )}
        </div>
    );
}
