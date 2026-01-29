import React from "react";

export function LeftInfoPanel() {
    return (
        <div className="h-full flex flex-col justify-between backdrop-blur-xl bg-white/40 border border-white/50 shadow-[0_8px_32px_rgba(0,0,0,0.05)] rounded-[2rem] p-8 lg:p-12 overflow-hidden transition-all hover:bg-white/50 hover:shadow-[0_8px_40px_rgba(0,0,0,0.08)]">
            {/* Header / Brand */}
            <div className="space-y-4">
                <div>
                    <span className="text-xs lg:text-sm font-bold tracking-wider text-neutral-500 uppercase bg-neutral-100/80 px-2 py-1 rounded inline-block mb-2">
                        Theme by anh ba hưng
                    </span>
                    <h1 className="text-4xl lg:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-br from-red-600 to-red-800 tracking-tighter drop-shadow-sm leading-[1.1]">
                        DMS Lô Tô
                    </h1>
                </div>
                <div className="h-1 w-20 bg-red-500 rounded-full" />
            </div>

            {/* Info Blocks */}
            <div className="flex-1 flex flex-col justify-center space-y-8 py-8">
                {/* Block A: Intro */}
                <div className="group">
                    <h3 className="text-lg font-bold text-neutral-800 flex items-center gap-2 mb-1 group-hover:text-red-600 transition-colors">
                        <span>🎯</span> Giới thiệu
                    </h3>
                    <p className="text-neutral-600 font-medium leading-relaxed">
                        Nền tảng học tập & giải trí nội bộ. Kết hợp giữa nghiệp vụ DMS và niềm vui quay số trúng thưởng mỗi ngày.
                    </p>
                </div>

                {/* Block B: How to */}
                <div className="group">
                    <h3 className="text-lg font-bold text-neutral-800 flex items-center gap-2 mb-1 group-hover:text-blue-600 transition-colors">
                        <span>🎲</span> Cách chơi nhanh
                    </h3>
                    <ul className="text-neutral-600 space-y-1 font-medium">
                        <li className="flex items-center gap-2"><span className="text-blue-500 text-xs">●</span> Đăng nhập vào hệ thống</li>
                        <li className="flex items-center gap-2"><span className="text-blue-500 text-xs">●</span> Nhập mã phòng để tham gia</li>
                        <li className="flex items-center gap-2"><span className="text-blue-500 text-xs">●</span> Chọn bộ vé số may mắn</li>
                        <li className="flex items-center gap-2"><span className="text-blue-500 text-xs">●</span> Chờ Admin quay số trúng thưởng!</li>
                    </ul>
                </div>

                {/* Block C: Notes */}
                <div className="group">
                    <h3 className="text-lg font-bold text-neutral-800 flex items-center gap-2 mb-1 group-hover:text-amber-600 transition-colors">
                        <span>⚠️</span> Lưu ý quan trọng
                    </h3>
                    <ul className="text-neutral-600 space-y-1 text-sm list-disc list-inside marker:text-amber-500">
                        <li>Mục đích chính là học tập & giải trí lành mạnh.</li>
                        <li>Vui lòng sử dụng ngôn từ văn minh trong phòng chat.</li>
                        <li>Mọi hành vi gian lận sẽ bị khóa tài khoản vĩnh viễn.</li>
                    </ul>
                </div>
            </div>

            {/* Footer / Credits */}
            <div className="pt-6 border-t border-neutral-200/50 flex flex-col gap-2 text-sm text-neutral-500 font-medium">
                <p>
                    Phát triển bởi
                    <span className="font-bold text-neutral-800 ml-1 hover:underline cursor-pointer">Anh Ba Hưng</span>
                </p>
                <div className="flex items-center gap-4 text-xs opacity-80">
                    <span className="hover:text-red-500 cursor-pointer transition-colors">Liên hệ Admin</span>
                    <span>•</span>
                    <span className="hover:text-red-500 cursor-pointer transition-colors">Điều khoản</span>
                    <span>•</span>
                    <span>v1.0.0</span>
                </div>
            </div>
        </div>
    );
}
