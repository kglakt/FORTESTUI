import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './Badge';
import { Search, Copy, User, Check, WifiOff, Lock, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';

export type PlayerStatus = "IN_LOBBY" | "SELECTING_TICKET" | "TICKET_LOCKED_WAITING" | "IN_GAME" | "DISCONNECTED" | "WINNER";

export interface Player {
    user: {
        id: string;
        username: string;
        displayName: string | null;
        avatar: string | null
    };
    role: "ADMIN" | "PLAYER";
    activityStatus: PlayerStatus;
    lockedTicketId: string | null;
}

interface RoomPlayersPanelProps {
    roomCode: string;
    players: Player[];
    maxPlayers?: number;
}

export function RoomPlayersPanel({ roomCode, players, maxPlayers = 20 }: RoomPlayersPanelProps) {
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<"ALL" | "ONLINE" | "LOCKED" | "UNLOCKED">("ALL");

    const copyCode = () => {
        navigator.clipboard.writeText(roomCode);
        toast.success("Đã sao chép mã phòng!");
    };

    const copyInvite = () => {
        const url = `${window.location.origin}/?room=${roomCode}`;
        navigator.clipboard.writeText(url);
        toast.success("Đã sao chép link mời!");
    };

    const filteredPlayers = useMemo(() => {
        return players.filter(p => {
            const nameMatch = (p.user.displayName || p.user.username).toLowerCase().includes(search.toLowerCase());
            if (!nameMatch) return false;

            if (filter === "LOCKED") return !!p.lockedTicketId;
            if (filter === "UNLOCKED") return !p.lockedTicketId;
            if (filter === "ONLINE") return p.activityStatus !== "DISCONNECTED";
            return true;
        });
    }, [players, search, filter]);

    const lockedCount = players.filter(p => !!p.lockedTicketId).length;
    const progress = Math.min(100, (lockedCount / players.length) * 100) || 0;

    const getStatusInfo = (status: string, locked: boolean) => {
        if (status === "DISCONNECTED") return { label: "Mất kết nối", color: "error", icon: WifiOff };
        if (locked) return { label: "Đã khóa vé", color: "success", icon: Lock };
        if (status === "SELECTING_TICKET") return { label: "Đang chọn...", color: "warning", icon: User };
        return { label: "Online", color: "default", icon: User };
    };

    return (
        <Card className="h-full flex flex-col shadow-lg border-white/40 bg-white/80 backdrop-blur-md overflow-hidden">
            {/* Header */}
            <CardHeader className="pb-3 border-b border-neutral-100 bg-white/50 space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Phòng Game</div>
                        <div className="flex items-center gap-2">
                            <span className="text-2xl font-mono font-bold text-primary-600 tracking-tight">{roomCode}</span>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={copyCode} title="Copy Mã">
                                <Copy className="w-3.5 h-3.5 text-neutral-400 hover:text-primary-600" />
                            </Button>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="text-xs font-medium text-neutral-500">Người chơi</div>
                        <div className="text-lg font-bold text-neutral-800">
                            {players.length}<span className="text-neutral-400 text-sm">/{maxPlayers}</span>
                        </div>
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-neutral-500 uppercase">
                        <span>Sẵn sàng</span>
                        <span>{lockedCount}/{players.length}</span>
                    </div>
                    <div className="h-1.5 w-full bg-neutral-100 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            </CardHeader>

            {/* Filters & Search */}
            <div className="p-3 border-b border-neutral-100 bg-white/30 space-y-2">
                <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-neutral-400" />
                    <Input
                        placeholder="Tìm người chơi..."
                        className="pl-9 h-9 text-sm bg-white/50 border-neutral-200 focus:bg-white transition-all"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex gap-1 overflow-x-auto pb-1 no-scrollbar md:flex-wrap">
                    {[
                        { id: "ALL", label: "Tất cả" },
                        { id: "ONLINE", label: "Online" },
                        { id: "LOCKED", label: "Đã khóa" },
                        { id: "UNLOCKED", label: "Chưa khóa" }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setFilter(tab.id as any)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors border ${filter === tab.id
                                ? 'bg-primary-50 border-primary-100 text-primary-700'
                                : 'bg-transparent border-transparent text-neutral-500 hover:bg-neutral-100'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* List */}
            <CardContent className="flex-1 overflow-y-auto p-0 bg-neutral-50/30 custom-scrollbar">
                {filteredPlayers.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-neutral-400 space-y-2">
                        <User className="w-8 h-8 opacity-20" />
                        <p className="text-sm">Không tìm thấy người chơi.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-neutral-100">
                        {filteredPlayers.map((p) => {
                            const { label, color, icon: Icon } = getStatusInfo(p.activityStatus, !!p.lockedTicketId);
                            const isHost = p.role === "ADMIN";
                            const avatar = p.user.avatar;
                            const isUrl = avatar && (avatar.startsWith("http") || avatar.startsWith("/") || avatar.startsWith("data:"));
                            const initial = (p.user.displayName || p.user.username || "?")[0]?.toUpperCase();

                            return (
                                <div key={p.user.id} className="flex items-center p-3 gap-3 hover:bg-white/60 transition-colors group">
                                    <div className="relative shrink-0">
                                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shadow-sm bg-gradient-to-br from-neutral-100 to-neutral-300 text-neutral-600 overflow-hidden relative border border-neutral-100">
                                            {/* Base Layer for Initials */}
                                            <span className="absolute inset-0 flex items-center justify-center z-0 text-neutral-500">
                                                {!isUrl ? (avatar || initial) : initial}
                                            </span>
                                            {/* Image Layer */}
                                            {isUrl && (
                                                <img
                                                    src={avatar}
                                                    alt={p.user.displayName || p.user.username}
                                                    className="w-full h-full object-cover relative z-10 bg-white"
                                                    onError={(e) => e.currentTarget.style.display = 'none'}
                                                />
                                            )}
                                        </div>
                                        {/* Status Dot */}
                                        <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${p.activityStatus === "DISCONNECTED" ? 'bg-neutral-400' : 'bg-emerald-500'
                                            }`} />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-semibold text-sm text-neutral-800 truncate">
                                                {p.user.displayName || p.user.username}
                                            </span>
                                            {isHost && (
                                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                                                    HOST
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1 mt-0.5">
                                            <Badge variant={color as any} className="h-5 px-1.5 text-[10px] gap-1 font-medium border-0">
                                                {label}
                                            </Badge>
                                        </div>
                                    </div>

                                    {/* Action slot? Maybe kick if admin */}
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>

            {/* Footer Invite */}
            <div className="p-3 border-t border-neutral-100 bg-white/50">
                <Button variant="default" className="w-full gap-2 shadow-md hover:shadow-lg transition-all" onClick={copyInvite}>
                    <UserPlus className="w-4 h-4" /> Mời bạn bè
                </Button>
            </div>
        </Card>
    );
}
