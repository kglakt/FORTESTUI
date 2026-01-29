import React from "react";
import { cn } from "./ui/card";

interface HistoryChipsProps {
    history: number[];
    maxDisplay?: number;
}

export function HistoryChips({ history, maxDisplay = 10 }: HistoryChipsProps) {
    // Show most recent first (assumed history is pushed in order, so reverse to show recent)
    // Actually typically history is [1, 2, 3]. Recent is last.
    // Let's display from right to left or left to right? 
    // Usually Last Out is most important. 
    // Let's reverse it visually.

    // Taking the last 'maxDisplay' numbers and reversing them for display
    const visibleHistory = [...history].reverse().slice(0, maxDisplay);

    return (
        <div className="w-full overflow-hidden">
            <div className="flex flex-wrap gap-2 justify-center md:justify-start items-center">
                <span className="text-xs font-semibold text-neutral-400 mr-2 uppercase tracking-wide">Lịch sử:</span>
                {visibleHistory.map((num, i) => (
                    <div
                        key={`${num}-${i}`}
                        className={cn(
                            "h-10 w-10 flex items-center justify-center rounded-full text-sm font-bold shadow-sm transition-all",
                            i === 0 ? "bg-neutral-800 text-white scale-110 ring-2 ring-neutral-200" : "bg-white text-neutral-600 border border-neutral-200"
                        )}
                    >
                        {num}
                    </div>
                ))}
            </div>
        </div>
    );
}
