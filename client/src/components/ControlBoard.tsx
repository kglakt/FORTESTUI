import React, { useState } from "react";
import { Button } from "./ui/button";
import toast from "react-hot-toast";

interface ControlBoardProps {
    roomName: string;
    roomCode: string;
    status: string;
    onlineCount: number;
    history: number[];
    isAdmin: boolean;
    isDrawing: boolean;
    onDraw: () => void;
    onReset: () => void;
    onCancel: () => void;
    currentNumber: number | null;
}

export function ControlBoard({
    roomName,
    roomCode,
    status,
    onlineCount,
    history,
    isAdmin,
    isDrawing,
    onDraw,
    onReset,
    onCancel,
    currentNumber,
}: ControlBoardProps) {
    const [confirmAction, setConfirmAction] = useState<"RESET" | "CANCEL" | null>(null);
    const [isActionLoading, setIsActionLoading] = useState(false);

    const handleCopyCode = () => {
        navigator.clipboard.writeText(roomCode);
        toast.success("Đã copy mã phòng!");
    };

    const handleConfirm = async () => {
        if (!confirmAction) return;
        setIsActionLoading(true);
        try {
            if (confirmAction === "RESET") {
                await onReset();
            } else if (confirmAction === "CANCEL") {
                await onCancel();
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsActionLoading(false);
            setConfirmAction(null);
        }
    };

    const getStatusChip = () => {
        switch (status) {
            case "IN_GAME": return <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-green-200 animate-pulse">Đang chơi</span>;
            case "INTERMISSION": return <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-blue-200">Tạm dừng</span>;
            case "ENDED": return <span className="bg-neutral-100 text-neutral-600 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-neutral-200">Kết thúc</span>;
            default: return <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-yellow-200">Đang chờ</span>;
        }
    };

    const latestNumber = history.length > 0 ? history[history.length - 1] : null;

    return (
        <div className="flex flex-col h-full bg-white border-r border-neutral-100 shadow-xl overflow-hidden relative z-30">
            {/* Header */}
            <div className="p-6 border-b border-neutral-100 bg-neutral-50/50">
                <div className="flex items-start justify-between mb-4">
                    <div>
                        <h1 className="text-xl font-black text-neutral-900 leading-tight mb-1 truncate max-w-[200px]" title={roomName}>
                            {roomName}
                        </h1>
                        <div className="flex items-center gap-2">
                            <button onClick={handleCopyCode} className="text-xs font-bold text-neutral-500 hover:text-neutral-900 bg-neutral-200/50 hover:bg-neutral-200 px-2 py-0.5 rounded transition-colors flex items-center gap-1" title="Click to copy">
                                #{roomCode}
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    {getStatusChip()}
                    <span className="text-xs font-medium text-neutral-400 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-green-500"></span>
                        {onlineCount} Online
                    </span>
                </div>
            </div>

            {/* BIG NUMBER DISPLAY */}
            <div className="p-6 flex flex-col items-center justify-center border-b border-neutral-100 bg-white relative overflow-hidden">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-1 relative z-10">Số vừa quay</span>
                <div className="relative z-10 text-8xl font-black text-red-600 leading-none tracking-tighter drop-shadow-sm">
                    {currentNumber ?? "--"}
                </div>
                {/* Decorative BG for number */}
                <div className="absolute inset-0 bg-red-50/30 rounded-full blur-3xl opacity-50 scale-150 transform translate-y-4"></div>
            </div>

            {/* Admin Actions */}
            {isAdmin && (
                <div className="p-4 space-y-3 bg-white border-b border-neutral-100">
                    <Button
                        size="xl"
                        className="w-full h-14 text-white text-lg font-black shadow-lg shadow-red-200 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700"
                        onClick={onDraw}
                        disabled={isDrawing || status !== 'IN_GAME'}
                    >
                        {isDrawing ? "Đang quay..." : "QUAY SỐ"}
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                        <Button variant="secondary" onClick={() => setConfirmAction("RESET")}>
                            Reset Game Mới
                        </Button>
                        <Button variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setConfirmAction("CANCEL")}>
                            Hủy Phòng
                        </Button>
                    </div>
                </div>
            )}

            {/* History Section */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-neutral-50/30">
                <div className="p-4 bg-white border-b border-neutral-100 flex items-center justify-between shadow-sm z-10">
                    <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Lịch sử quay ({history.length})</span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                    {/* Latest Chip */}
                    {latestNumber && (
                        <div className="mb-6 flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-neutral-100 shadow-sm">
                            <span className="text-xs text-neutral-400 font-bold mb-1 uppercase">Số vừa quay</span>
                            <div className="w-16 h-16 rounded-full bg-neutral-900 text-white flex items-center justify-center text-3xl font-black shadow-lg shadow-neutral-200">
                                {latestNumber}
                            </div>
                        </div>
                    )}

                    {/* Grid */}
                    {history.length > 0 ? (
                        <div className="grid grid-cols-5 gap-2">
                            {[...history].reverse().map((num, i) => (
                                <div
                                    key={i}
                                    className={`
                                        aspect-square rounded-xl flex items-center justify-center text-sm font-bold shadow-sm border
                                        ${i === 0 ? 'bg-white text-neutral-900 border-neutral-900 border-2' : 'bg-white text-neutral-500 border-neutral-100'}
                                    `}
                                >
                                    {num}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-10 text-neutral-400 text-sm">
                            Chưa có số nào được quay
                        </div>
                    )}
                </div>
            </div>

            {/* Confirm Modal */}
            {confirmAction && (
                <div className="absolute inset-0 z-50 bg-white/90 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in">
                    <div className="w-full text-center">
                        <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center text-3xl mb-4 ${confirmAction === 'RESET' ? 'bg-blue-100 text-blue-600' : 'bg-red-100 text-red-600'}`}>
                            {confirmAction === 'RESET' ? '🔄' : '⚠️'}
                        </div>
                        <h3 className="text-xl font-bold text-neutral-900 mb-2">
                            {confirmAction === 'RESET' ? 'Bắt đầu ván mới?' : 'Hủy phòng chơi?'}
                        </h3>
                        <p className="text-sm text-neutral-500 mb-6 px-2">
                            {confirmAction === 'RESET'
                                ? 'Toàn bộ vé và trạng thái hiện tại sẽ được làm mới. Người chơi sẽ cần chọn vé lại.'
                                : 'Hành động này không thể hoàn tác. Tất cả người chơi sẽ bị ngắt kết nối.'}
                        </p>
                        <div className="space-y-3">
                            <Button
                                size="lg"
                                className={`w-full ${confirmAction === 'RESET' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'}`}
                                onClick={handleConfirm}
                                disabled={isActionLoading}
                            >
                                {isActionLoading ? 'Đang xử lý...' : (confirmAction === 'RESET' ? 'Xác nhận Reset' : 'Xác nhận Hủy')}
                            </Button>
                            <Button variant="ghost" className="w-full" onClick={() => setConfirmAction(null)} disabled={isActionLoading}>
                                Quay lại
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Add to your global CSS or styles/theme.css:
// .custom-scrollbar::-webkit-scrollbar { width: 6px; }
// .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
// .custom-scrollbar::-webkit-scrollbar-thumb { background: #e5e5e5; border-radius: 10px; }
