import { useEffect, useState } from "react";
import { clsx } from "../lib/utils";

type Ticket = {
    id: string;
    index: number;
    data: number[];
    lockedByUserId: string | null;
};

export function TicketGrid(props: {
    tickets: Ticket[];
    selectedId: string | null;
    onSelect: (id: string) => void;
}) {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {props.tickets.map(t => {
                const locked = !!t.lockedByUserId;
                const isSelected = props.selectedId === t.id;

                return (
                    <button
                        key={t.id}
                        className={clsx(
                            "group relative rounded-2xl p-4 text-left transition-all duration-200 ease-in-out",
                            isSelected ? "bg-white ring-2 ring-kido-red-600 shadow-xl scale-[1.02] z-10" : "bg-white/60 hover:bg-white border border-transparent hover:border-neutral-200 hover:shadow-md hover:-translate-y-1",
                            locked && "opacity-50 grayscale cursor-not-allowed hover:transform-none hover:shadow-none bg-neutral-100" // Locked style
                        )}
                        onClick={() => !locked && props.onSelect(t.id)}
                        disabled={locked}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <span className={clsx(
                                "text-xs font-bold uppercase tracking-wider",
                                isSelected ? "text-kido-red-600" : "text-neutral-500"
                            )}>
                                Vé #{t.index}
                            </span>
                            {isSelected && <span className="h-2 w-2 rounded-full bg-kido-red-600 animate-pulse"></span>}
                        </div>

                        {/* Grid without borders, just clean spacing */}
                        <div className="grid grid-cols-9 gap-1">
                            {t.data.map((n, i) => (
                                <div
                                    key={i}
                                    className={clsx(
                                        "aspect-[3/4] rounded-sm flex items-center justify-center text-[10px] font-medium transition-colors",
                                        n === 0
                                            ? "invisible"
                                            : isSelected ? "bg-red-50 text-kido-red-700" : "bg-neutral-100 text-neutral-600 group-hover:bg-neutral-50"
                                    )}
                                >
                                    {n !== 0 ? n : ""}
                                </div>
                            ))}
                        </div>
                    </button>
                );
            })}
        </div>
    );
}

const COLORS = [
    { name: "Đỏ", class: "bg-red-600 border-red-600 text-white" },
    { name: "Cam", class: "bg-orange-600 border-orange-600 text-white" },
    { name: "Vàng", class: "bg-yellow-500 border-yellow-500 text-white" },
    { name: "Lục", class: "bg-lime-600 border-lime-600 text-white" },
    { name: "Xanh lá", class: "bg-green-600 border-green-600 text-white" },
    { name: "Ngọc bích", class: "bg-emerald-600 border-emerald-600 text-white" },
    { name: "Xanh mòng két", class: "bg-teal-600 border-teal-600 text-white" },
    { name: "Xanh lơ", class: "bg-cyan-600 border-cyan-600 text-white" },
    { name: "Xanh trời", class: "bg-sky-600 border-sky-600 text-white" },
    { name: "Xanh dương", class: "bg-blue-600 border-blue-600 text-white" },
    { name: "Chàm", class: "bg-indigo-600 border-indigo-600 text-white" },
    { name: "Tím", class: "bg-violet-600 border-violet-600 text-white" },
    { name: "Hồng cánh sen", class: "bg-fuchsia-600 border-fuchsia-600 text-white" },
    { name: "Hồng", class: "bg-pink-600 border-pink-600 text-white" },
    { name: "Hoa hồng", class: "bg-rose-600 border-rose-600 text-white" },
    { name: "Đen", class: "bg-neutral-900 border-neutral-900 text-white" },
];

export function TicketPreview(props: { data: number[]; drawn: Set<number> }) {
    const [marked, setMarked] = useState<Set<number>>(new Set());
    const [colorIdx, setColorIdx] = useState(0);

    // Reset marking when ticket data changes significantly (optional check)
    // Actually if data array reference changes, we might want to reset? 
    // But data prop often changes due to parent re-render. 
    // For now assuming data content is stable for the same ticket.

    const currentColor = COLORS[colorIdx]!;

    // Logic to detect Waiting/Suspense Rows (4 matches out of 5 numbers)
    const rowCount = Math.ceil(props.data.length / 9);
    const rowStatuses = Array.from({ length: rowCount }, (_, rowIdx) => {
        const start = rowIdx * 9;
        const end = start + 9;
        const rowItems = props.data.slice(start, end);
        const numbersInRow = rowItems.filter(n => n !== 0);
        const drawnCount = numbersInRow.reduce((count, n) => count + (props.drawn.has(n) ? 1 : 0), 0);

        if (numbersInRow.length > 0 && drawnCount === numbersInRow.length) return "WINNING";
        if (numbersInRow.length > 0 && drawnCount === numbersInRow.length - 1) return "WAITING";
        return "NONE";
    });

    return (
        <div className="rounded-[1.5rem] border border-neutral-100 bg-white p-3 sm:p-6 shadow-sm">
            <div className="flex flex-col gap-2 mb-3 sm:mb-6">
                <div className="flex items-center justify-between">
                    <div className="text-xs sm:text-base font-bold uppercase tracking-widest text-neutral-400">Màu đánh dấu</div>
                    <span className="text-[10px] text-neutral-300 font-medium sm:hidden">Trượt để xem thêm &rarr;</span>
                </div>
                {/* Scrollable Color Picker on Mobile */}
                <div className="flex overflow-x-auto gap-3 pb-2 -mx-2 px-2 scrollbar-none sm:flex-wrap sm:justify-center sm:overflow-visible sm:p-0 sm:gap-2">
                    {COLORS.map((c, i) => (
                        <button
                            key={i}
                            className={clsx(
                                "w-8 h-8 sm:w-8 sm:h-8 rounded-full border-2 transition-all shrink-0 hover:scale-110 shadow-sm active:scale-95",
                                c.class.replace("text-white", ""),
                                i === colorIdx ? "ring-2 ring-offset-2 ring-neutral-300 scale-110" : "opacity-70 hover:opacity-100 scale-100"
                            )}
                            onClick={() => setColorIdx(i)}
                            title={c.name}
                        />
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-9 gap-1 sm:gap-2">
                {props.data.map((n, i) => {
                    const rowIdx = Math.floor(i / 9);
                    const rowStatus = rowStatuses[rowIdx];
                    const isWinningRow = rowStatus === "WINNING";
                    const isSuspenseRow = rowStatus === "WAITING";

                    const isMarked = marked.has(n);

                    // Determine if this specific cell is the one we are waiting for in a suspense row
                    // (It's a valid number, and it hasn't been drawn yet)
                    const isWaitingTarget = isSuspenseRow && n !== 0 && !props.drawn.has(n);

                    // Highlight UNMARKED numbers in a winning row (User missed marking it!)
                    const isWinningTarget = isWinningRow && n !== 0 && !isMarked && props.drawn.has(n);

                    if (n === 0) {
                        // Highlight empty cells in a suspense row lightly to connect the row visually
                        return <div key={i} className={clsx((isSuspenseRow || isWinningRow) && "bg-yellow-100/50 rounded-sm animate-pulse")} />;
                    }
                    return (
                        <button
                            key={i}
                            className={clsx(
                                "aspect-[3/4] rounded-lg sm:rounded-xl flex items-center justify-center text-base sm:text-2xl font-bold transition-all duration-200 relative",
                                (isSuspenseRow || isWinningRow) ? "z-20" : "z-10",
                                isMarked
                                    ? clsx(
                                        currentColor.class,
                                        "shadow-lg scale-105",
                                        // If marked AND suspense row -> Gold Ring Pulse
                                        isSuspenseRow ? "ring-4 ring-yellow-400 ring-offset-1 animate-pulse" : "ring-1 sm:ring-2 ring-white ring-opacity-50",
                                        // Winner Ring
                                        isWinningRow && "ring-4 ring-green-500 ring-offset-1 shadow-green-200"
                                    )
                                    : clsx(
                                        // Not Marked
                                        "bg-neutral-50 border border-neutral-100 text-neutral-700 hover:bg-white hover:shadow-md hover:-translate-y-0.5",
                                        // If waiting target (The 1 missing number) -> Extreme highlight
                                        // NEW EFFECT: Gradient Background + Beat + Ring + shadow
                                        isWaitingTarget && "bg-gradient-to-br from-yellow-300 via-orange-400 to-red-500 border-none text-white scale-110 shadow-2xl shadow-orange-500/50 ring-4 ring-yellow-300 ring-offset-2 animate-[pulse_0.5s_cubic-bezier(0.4,0,0.6,1)_infinite]",
                                        // If winning target (Unmarked Winner) -> Extreme highlight GREEN
                                        isWinningTarget && "bg-green-300 border-green-500 text-green-900 scale-110 shadow-xl ring-4 ring-green-400 ring-offset-1 animate-pulse"
                                    )
                            )}
                            onClick={() => {
                                setMarked(prev => {
                                    const next = new Set(prev);
                                    if (next.has(n)) next.delete(n);
                                    else next.add(n);
                                    return next;
                                });
                            }}
                        >
                            {n}
                            {/* Star icon for waiting target */}
                            {isWaitingTarget && (
                                <span className="absolute -top-2 -right-2 text-xl animate-spin-slow">⭐</span>
                            )}
                            {isWinningTarget && (
                                <span className="absolute -top-2 -right-2 text-xl animate-bounce">🏆</span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
