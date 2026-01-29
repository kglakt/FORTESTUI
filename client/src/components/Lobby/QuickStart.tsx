import React from 'react';
import { Card, CardContent } from '../ui/card';
import { Keyboard, FileText, Lock } from 'lucide-react';

export function QuickStart() {
    const steps = [
        {
            icon: Keyboard,
            title: "1. Nhập mã",
            desc: "Nhập mã phòng từ Host hoặc chọn phòng có sẵn"
        },
        {
            icon: FileText,
            title: "2. Chọn vé",
            desc: "Chọn bộ số bạn thích. Nhanh tay kẻo hết!"
        },
        {
            icon: Lock,
            title: "3. Khóa vé",
            desc: "Bấm 'Sẵn sàng' và chờ Host bắt đầu game"
        }
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {steps.map((step, idx) => (
                <Card key={idx} className="bg-white/40 border-white/20 shadow-sm backdrop-blur-md">
                    <CardContent className="p-4 flex items-center gap-3">
                        <div className="p-2 bg-primary-100 text-primary-600 rounded-full shrink-0">
                            <step.icon className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-800 text-sm">{step.title}</h4>
                            <p className="text-xs text-muted-foreground leading-tight">{step.desc}</p>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
