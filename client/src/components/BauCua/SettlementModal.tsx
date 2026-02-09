// client/src/components/BauCua/SettlementModal.tsx
// Modal hiển thị kết quả kết thúc phòng

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BauCuaFinalSettlement, INITIAL_POINTS } from "./types";

interface SettlementModalProps {
    isOpen: boolean;
    settlements: BauCuaFinalSettlement[];
    onClose: () => void;
}

export function SettlementModal({ isOpen, settlements, onClose }: SettlementModalProps) {
    if (!isOpen || settlements.length === 0) return null;

    // Sort by totalPoints (điểm hiện tại, không cần trừ INITIAL_POINTS nữa)
    const sortedSettlements = [...settlements].sort((a, b) => {
        return b.totalPoints - a.totalPoints; // High to low
    });

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden"
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 p-5 text-center">
                            <div className="text-4xl mb-2">�</div>
                            <h2 className="text-xl font-bold text-white">Tổng Kết Phòng</h2>
                            <p className="text-white/80 text-sm mt-1">Quyết toán điểm còn lại</p>
                        </div>

                        {/* Settlement List */}
                        <div className="p-4 max-h-[400px] overflow-y-auto">
                            <div className="space-y-2">
                                {sortedSettlements.map((settlement, index) => {
                                    // totalPoints là tổng điểm hiện tại của người chơi
                                    const points = settlement.totalPoints;
                                    const hasPoints = points > 0;
                                    const noPoints = points === 0;

                                    return (
                                        <motion.div
                                            key={settlement.playerId}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.1 }}
                                            className={`
                                                flex items-center justify-between p-3 rounded-xl border
                                                ${hasPoints ? "bg-emerald-50 border-emerald-200" : "bg-gray-50 border-gray-200"}
                                            `}
                                        >
                                            {/* Player Info */}
                                            <div className="flex items-center gap-3">
                                                <div className={`
                                                    w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm
                                                    ${index === 0 && hasPoints ? "bg-yellow-400 text-yellow-900" : "bg-gray-200 text-gray-600"}
                                                `}>
                                                    {index === 0 && hasPoints ? "👑" : index + 1}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-800">
                                                        {settlement.displayName}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        Còn lại: {points} điểm
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Settlement Amount */}
                                            <div className="text-right">
                                                <div className={`
                                                    text-lg font-bold
                                                    ${hasPoints ? "text-emerald-600" : "text-gray-600"}
                                                `}>
                                                    {hasPoints ? `+${points}` : "0"}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {hasPoints ? "Admin trả lại" : "Hết điểm"}
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>

                            {/* Legend */}
                            <div className="mt-4 p-3 bg-gray-50 rounded-xl text-sm text-gray-600">
                                <div className="font-medium mb-2">💡 Quyết toán:</div>
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="w-3 h-3 bg-emerald-400 rounded"></span>
                                        <span>Còn điểm: Admin trả lại tiền</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="w-3 h-3 bg-gray-400 rounded"></span>
                                        <span>Hết điểm: Không trả</span>
                                    </div>
                                </div>
                                <div className="mt-2 text-xs text-gray-500">
                                    Tỷ lệ: 1 điểm = 1,000 VNĐ
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-4 bg-gray-50 border-t">
                            <button
                                onClick={onClose}
                                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-500 
                                    text-white font-bold rounded-xl hover:opacity-90 transition-opacity"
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
