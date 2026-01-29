import { useEffect, useState } from "react";
import { getLeaderboard } from "../lib/api";
import { Button } from "./Button";
import { useBackground } from "./Background";

export function LeaderboardPanel() {
    const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
    const [rows, setRows] = useState<Array<{ userId: string; count: number; user: any | null }>>([]);
    const { mode } = useBackground();

    useEffect(() => {
        (async () => {
            try {
                const data = await getLeaderboard(period);
                setRows(data.top ?? []);
            } catch (e) { console.error(e); }
        })();
    }, [period]);

    // Translucent if slideshow
    const containerClass = mode === "slideshow"
        ? "bg-white/80 backdrop-blur-md border-white/40 shadow-sm"
        : "bg-white border-neutral-200 shadow-sm";

    const itemClass = mode === "slideshow"
        ? "border-neutral-200/50 bg-white/50"
        : "border-neutral-200";

    return (
        <div className={`rounded-2xl border transition-all duration-300 overflow-hidden ${containerClass}`}>
            <div className={`p-3 border-b flex items-center justify-between ${mode === 'slideshow' ? 'border-neutral-200/50' : 'border-neutral-200'}`}>
                <div className="font-semibold text-sm">Leaderboard</div>
                <div className="flex gap-2">
                    <Button size="icon" className="text-xs px-2 h-7" variant={period === "weekly" ? "primary" : "secondary"} onClick={() => setPeriod("weekly")}>Tuần</Button>
                    <Button size="icon" className="text-xs px-2 h-7" variant={period === "monthly" ? "primary" : "secondary"} onClick={() => setPeriod("monthly")}>Tháng</Button>
                </div>
            </div>

            <div className="p-3 space-y-2">
                {rows.map((r, idx) => (
                    <div key={r.userId} className={`flex items-center justify-between rounded-xl border px-3 py-2 ${itemClass}`}>
                        <div className="flex items-center gap-2">
                            <div className="text-sm font-semibold w-6 text-neutral-500">#{idx + 1}</div>
                            <div className="h-8 w-8 rounded-full border border-neutral-200 bg-neutral-50 flex items-center justify-center shrink-0">
                                {r.user?.avatar ?? "🙂"}
                            </div>
                            <div className="text-sm font-semibold truncate max-w-[100px]">
                                {(r.user?.displayName ?? r.user?.username) ?? r.userId}
                            </div>
                        </div>
                        <div className="text-sm font-bold text-kido-red-600">{r.count}</div>
                    </div>
                ))}
                {rows.length === 0 && <div className="text-center text-xs text-neutral-500 py-2">Loading...</div>}
            </div>
        </div>
    );
}
