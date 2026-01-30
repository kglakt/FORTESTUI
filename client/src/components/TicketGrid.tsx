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

    return (
        <div className="rounded-3xl border border-neutral-100 bg-white p-3 sm:p-4 shadow-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 mb-3 sm:mb-4">
                <div className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-neutral-500 text-center sm:text-left">Màu đánh dấu</div>
                <div className="flex flex-wrap gap-1.5 justify-center">
                    {COLORS.map((c, i) => (
                        <button
                            key={i}
                            className={clsx(
                                "h-4 w-4 sm:h-5 sm:w-5 rounded-full transition-transform active:scale-95",
                                c.class.replace("text-white", ""),
                                i === colorIdx ? "ring-2 ring-offset-2 ring-neutral-900 scale-110" : "opacity-40 hover:opacity-100 scale-100"
                            )}
                            onClick={() => setColorIdx(i)}
                            title={c.name}
                        />
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-9 gap-1 sm:gap-1.5">
                {props.data.map((n, i) => {
                    const isMarked = marked.has(n);
                    const isDrawn = props.drawn.has(n);

                    if (n === 0) {
                        return <div key={i} className="" />;
                    }
                    return (
                        <button
                            key={i}
                            className={clsx(
                                "aspect-[3/4] rounded-lg sm:rounded-xl flex items-center justify-center text-sm sm:text-lg font-bold transition-all duration-200",
                                isMarked
                                    ? clsx(currentColor.class, "shadow-md scale-105")
                                    : "bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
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
                            {/* {isDrawn && !isMarked && (
                                <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                            )} */}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
