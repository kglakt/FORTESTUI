import { clsx, formatName } from "../lib/utils";
import { useBackground } from "./Background";

type Player = {
    user: { id: string; username: string; displayName: string | null; avatar: string | null };
    role: "ADMIN" | "PLAYER";
    activityStatus: string;
    lastSeenAt: string;
    lockedTicketId: string | null;
};

function statusLabel(s: string) {
    switch (s) {
        case "IN_LOBBY": return "Đang ở sảnh";
        case "SELECTING_TICKET": return "Đang chọn vé";
        case "TICKET_LOCKED_WAITING": return "Đã khóa vé";
        case "IN_GAME": return "Đang chơi";
        case "CLAIMED_BINGO": return "Đã bấm Bingo!";
        case "WINNER": return "Thắng";
        case "DISCONNECTED": return "Mất kết nối";
        case "IDLE": return "Idle";
        default: return s;
    }
}

function statusStyle(s: string) {
    if (s === "WINNER") return "bg-semantic-success/15 text-semantic-success";
    if (s === "DISCONNECTED") return "bg-neutral-200 text-neutral-600";
    if (s === "CLAIMED_BINGO") return "bg-semantic-warning/15 text-semantic-warning";
    if (s === "IN_GAME") return "bg-semantic-info/15 text-semantic-info";
    if (s === "TICKET_LOCKED_WAITING") return "bg-accent-gold/25 text-neutral-900";
    return "bg-neutral-100 text-neutral-700";
}

export function PlayersList({ players }: { players: Player[] }) {
    const { mode } = useBackground();

    // Translucent items if slideshow
    const itemClass = mode === "slideshow"
        ? "bg-white/60 border-white/40 backdrop-blur-sm"
        : "bg-white border-neutral-200";

    return (
        <div className="space-y-2">
            {players.map(p => (
                <div
                    key={p.user.id}
                    className={clsx(
                        "flex items-center justify-between rounded-xl border px-3 py-2 transition-colors",
                        itemClass,
                        p.activityStatus === "DISCONNECTED" ? "opacity-60" : ""
                    )}
                >
                    <div className="flex items-center gap-2">
                        <div className="h-9 w-9 rounded-full border border-neutral-200 bg-neutral-50 flex items-center justify-center text-sm font-bold overflow-hidden relative shrink-0">
                            {(() => {
                                const avatar = p.user?.avatar;
                                const isUrl = avatar && (avatar.startsWith("http") || avatar.startsWith("/") || avatar.startsWith("data:"));
                                const initial = (p.user.displayName || p.user.username || "?")[0]?.toUpperCase();

                                return (
                                    <>
                                        <span className="absolute inset-0 flex items-center justify-center z-0">
                                            {!isUrl ? (avatar || initial) : initial}
                                        </span>
                                        {isUrl && (
                                            <img
                                                src={avatar}
                                                alt={p.user.username}
                                                className="w-full h-full object-cover relative z-10"
                                                onError={(e) => e.currentTarget.style.display = 'none'}
                                            />
                                        )}
                                    </>
                                );
                            })()}
                        </div>
                        <div className="min-w-0">
                            <div className="text-sm font-semibold truncate max-w-[120px] sm:max-w-xs">
                                {p.user.displayName || p.user.username}
                            </div>
                            <div className="text-[10px] text-neutral-500 uppercase font-bold tracking-wider">
                                {p.role}
                            </div>
                        </div>
                    </div>

                    <div className={clsx("text-xs px-2 py-1 rounded-full font-medium whitespace-nowrap", statusStyle(p.activityStatus))}>
                        {statusLabel(p.activityStatus)}
                    </div>
                </div>
            ))}
            {players.length === 0 && (
                <div className="py-4 text-center text-sm text-neutral-500 italic">
                    Chưa có người chơi nào
                </div>
            )}
        </div>
    );
}
