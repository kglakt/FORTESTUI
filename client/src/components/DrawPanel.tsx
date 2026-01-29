import React, { useEffect, useState } from "react";
import { cn } from "./ui/card";

interface DrawPanelProps {
    currentNumber: number | null;
    isDrawing: boolean;
}

export function DrawPanel({ currentNumber, isDrawing }: DrawPanelProps) {
    const [displayNum, setDisplayNum] = useState<number | string>("--");
    const [animate, setAnimate] = useState(false);

    useEffect(() => {
        if (isDrawing) {
            setAnimate(true);
            const interval = setInterval(() => {
                setDisplayNum(Math.floor(Math.random() * 90) + 1);
            }, 50);
            return () => clearInterval(interval);
        } else {
            setAnimate(false);
            if (currentNumber) {
                setDisplayNum(currentNumber);
            }
        }
    }, [isDrawing, currentNumber]);

    return (
        <div className="flex flex-col items-center justify-center p-4 md:p-6 relative">
            {/* Soft decorative BG */}
            <div className="absolute inset-0 overflow-hidden rounded-3xl">
                <div className={cn(
                    "absolute inset-0 bg-gradient-to-br from-kido-red-50 to-orange-50 rounded-full blur-3xl opacity-50 transition-transform duration-1000",
                    animate ? "scale-110" : "scale-100"
                )} />
            </div>

            <div className="relative z-10 text-center py-2">
                <div className="text-sm font-medium text-neutral-500 uppercase tracking-widest mb-2">
                    {isDrawing ? "Đang quay..." : "Số vừa quay"}
                </div>
                <div className={cn(
                    "text-9xl md:text-[12rem] font-bold tabular-nums tracking-tighter transition-all duration-300 leading-tight py-4",
                    isDrawing ? "text-neutral-400 blur-sm scale-90" : "text-kido-red-600 scale-100 drop-shadow-sm"
                )}>
                    {displayNum}
                </div>
            </div>
        </div>
    );
}
