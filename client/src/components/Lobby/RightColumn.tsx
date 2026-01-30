import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../Badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import { getSocket } from "../../lib/socket";

interface OnlineUser {
    userId: string;
    username: string;
    displayName?: string;
    avatar?: string | null;
    status: string;
    roomId?: string;
}

const STATUS_CONFIG: Record<string, { label: string, color: string, icon: string }> = {
    "Sảnh chờ": { label: "Sảnh chờ", color: "bg-emerald-100 text-emerald-700", icon: "🟢" },
    "Đang nhập ID phòng": { label: "Đang nhập ID", color: "bg-blue-100 text-blue-700", icon: "⌨️" },
    "Đã vào phòng chờ": { label: "Trong phòng chờ", color: "bg-blue-100 text-blue-700", icon: "🚪" },
    "Đang chọn vé": { label: "Đang chọn vé", color: "bg-amber-100 text-amber-700", icon: "🎫" },
    "Đã khóa vé": { label: "Đã khóa vé", color: "bg-purple-100 text-purple-700", icon: "🔒" },
    "Chờ Admin bắt đầu": { label: "Đợi bắt đầu", color: "bg-purple-100 text-purple-700", icon: "⏳" },
    "Trong trận": { label: "Trong trận", color: "bg-rose-100 text-rose-700", icon: "🎮" },
};

export function RightColumn() {
    const [players, setPlayers] = useState<OnlineUser[]>([]);

    useEffect(() => {
        let mounted = true;
        const init = async () => {
            try {
                const socket = await getSocket();
                if (!mounted) return;

                socket.on("online_users_update", (users: OnlineUser[]) => {
                    if (mounted) setPlayers(users);
                });
            } catch (e) {
                console.warn("Socket init failed in RightColumn");
            }
        };
        init();

        return () => {
            mounted = false;
            getSocket().then(socket => {
                socket.off("online_users_update");
            });
        };
    }, []);

    return (
        <div className="flex flex-col gap-4 h-full min-h-0">
            {/* Card 1: Player Status - Takes priority and flexible height */}
            <Card className="flex-1 bg-white/80 backdrop-blur border-white/60 shadow-sm overflow-hidden flex flex-col min-h-[300px]">
                <CardHeader className="py-3 px-4 border-b border-neutral-100 bg-white/50 shrink-0">
                    <CardTitle className="text-sm uppercase tracking-wider font-bold text-neutral-500 flex items-center justify-between">
                        <span className="flex items-center gap-2">👥 TRẠNG THÁI ({players.length})</span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0 overflow-y-auto flex-1 custom-scrollbar">
                    <div className="divide-y divide-neutral-50">
                        {players.length === 0 ? (
                            <div className="p-4 text-center text-neutral-400 text-sm">Đang tải danh sách...</div>
                        ) : (
                            players.map(p => {
                                const st = STATUS_CONFIG[p.status] || { label: p.status, color: "bg-gray-100 text-gray-600", icon: "⚪" };
                                const avatar = p.avatar;
                                const isUrl = avatar && (avatar.startsWith("http") || avatar.startsWith("/") || avatar.startsWith("data:"));
                                const displayName = p.displayName || p.username;
                                const initial = displayName.charAt(0).toUpperCase();

                                return (
                                    <div key={p.userId} className="flex items-center justify-between px-4 py-3 hover:bg-white/80 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-xs font-bold text-neutral-600 border border-neutral-200 overflow-hidden relative shrink-0">
                                                {!isUrl ? (
                                                    <span className="absolute inset-0 flex items-center justify-center z-0">
                                                        {avatar || initial}
                                                    </span>
                                                ) : (
                                                    <img
                                                        src={avatar}
                                                        alt={displayName}
                                                        className="w-full h-full object-cover relative z-10"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                            e.currentTarget.parentElement?.querySelector('span')?.classList.remove('hidden');
                                                        }}
                                                    />
                                                )}
                                                {/* Fallback span that shows if image fails (controlled by onError above if we structured it that way, but here we conditionally render. 
                                                    Actually, let's render both if it's a URL, so if IMG fails, we see text.
                                                */}
                                                 {isUrl && (
                                                    <span className="absolute inset-0 flex items-center justify-center z-0">
                                                        {initial}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold text-neutral-800 leading-none truncate max-w-[120px]">{displayName}</span>
                                                {p.roomId && <span className="text-[10px] text-neutral-400 mt-1">Phòng: {p.roomId}</span>}
                                            </div>
                                        </div>
                                        <Badge variant="outline" className={`text-[10px] px-2 py-0.5 border-0 whitespace-nowrap ${st.color}`}>
                                            <span className="mr-1">{st.icon}</span> {st.label}
                                        </Badge>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Card 2: Leaderboard - Fixed height/Less priority */}
            <Card className="shrink-0 h-[350px] bg-white/80 backdrop-blur border-white/60 shadow-sm overflow-hidden flex flex-col">
                <Tabs defaultValue="wins" className="flex flex-col h-full">
                    <div className="px-4 py-3 border-b border-neutral-100 bg-white/50 flex justify-between items-center shrink-0">
                        <span className="text-sm uppercase tracking-wider font-bold text-neutral-500 flex gap-2">🏆 Vinh Danh</span>
                        <TabsList className="h-7 bg-neutral-100 p-0.5">
                            <TabsTrigger value="wins" className="text-[10px] px-2 py-0.5 h-6 rounded-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">Thắng</TabsTrigger>
                            <TabsTrigger value="played" className="text-[10px] px-2 py-0.5 h-6 rounded-sm data-[state=active]:bg-white data-[state=active]:shadow-sm">Chơi nhiều</TabsTrigger>
                        </TabsList>
                    </div>

                    <CardContent className="p-0 overflow-y-auto flex-1 custom-scrollbar">
                        <TabsContent value="wins" className="m-0 h-full">
                            <LeaderboardContent type="wins" />
                        </TabsContent>
                        <TabsContent value="played" className="m-0 h-full">
                            <LeaderboardContent type="played" />
                        </TabsContent>
                    </CardContent>
                </Tabs>
            </Card>
        </div>
    );
}

function LeaderboardContent({ type }: { type: "wins" | "played" }) {
    // Mock Data
    const data = Array.from({ length: 8 }).map((_, i) => ({
        rank: i + 1,
        name: `User Top ${i + 1}`,
        games: Math.floor(Math.random() * 50) + 10,
        wins: type === 'wins' ? 10 - i : Math.floor(Math.random() * 5),
    }));

    return (
        <table className="w-full text-sm text-left">
            <thead className="text-xs text-neutral-400 bg-neutral-50/50 uppercase font-semibold sticky top-0 backdrop-blur-sm">
                <tr>
                    <th className="px-4 py-2 w-10">#</th>
                    <th className="px-2 py-2">Tên</th>
                    <th className="px-2 py-2 text-center">Chơi</th>
                    <th className="px-4 py-2 text-right">Thắng</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-neutral-50">
                {data.map((row) => (
                    <tr key={row.rank} className="hover:bg-white/60 transition-colors">
                        <td className="px-4 py-2 font-mono text-neutral-400">
                            {row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : row.rank}
                        </td>
                        <td className="px-2 py-2 font-medium text-neutral-700">{row.name}</td>
                        <td className="px-2 py-2 text-center text-neutral-500">{row.games}</td>
                        <td className="px-4 py-2 text-right font-bold text-red-600">{row.wins}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
