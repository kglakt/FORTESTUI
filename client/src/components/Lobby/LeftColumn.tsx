import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

export function LeftColumn() {
    return (
        <div className="w-full flex flex-col gap-4">
            <Card className="bg-white/80 backdrop-blur border-white/60 shadow-sm hover:shadow-md transition-all">
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm uppercase tracking-wider font-bold text-neutral-500 flex items-center gap-2">
                        ℹ️ Thông tin
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-neutral-700">
                    <div className="space-y-1">
                        <strong className="block text-neutral-900">Quy tắc Lô Tô</strong>
                        <p>Người quản trò sẽ quay số ngẫu nhiên từ 1-90. Người chơi có vé chứa số đó sẽ được đánh dấu.</p>
                    </div>
                    <div className="space-y-1">
                        <strong className="block text-neutral-900">Điều kiện thắng</strong>
                        <ul className="list-disc list-inside bg-neutral-50 p-2 rounded-lg text-xs">
                            <li>1 dòng ngang (Kinh điển)</li>
                            <li>2 dòng ngang (Khó)</li>
                            <li>Full house (Đặc biệt)</li>
                        </ul>
                    </div>
                    <div className="pt-2 border-t border-dashed border-neutral-200">
                        <div className="flex justify-between items-center text-xs text-neutral-400">
                            <span>Changelog v1.2</span>
                            <span>29/01/2026</span>
                        </div>
                        <p className="text-xs text-neutral-500 mt-1">
                            - Cập nhật giao diện Sảnh chờ.<br />
                            - Tối ưu hiệu ứng hạt.<br />
                            - Sửa lỗi mất kết nối.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
