import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { clearAuth, readAuth } from "../lib/auth";
import { getSocket } from "../lib/socket";

// UI Components
import { Button } from "../components/Button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { TicketGrid, TicketPreview } from "../components/TicketGrid";
import { PlayersList } from "../components/PlayersList";
import { TopBar } from "../components/TopBar";
import { BackgroundParticles } from "../components/BackgroundParticles";
import { useLobbyBackground } from "../components/Lobby/BackgroundContext";
import { RoomPlayersPanel } from "../components/RoomPlayersPanel";

export default function TicketSelect() {
    const nav = useNavigate();
    const auth = readAuth();
    const { preset } = useLobbyBackground();

    const [socket, setSocket] = useState<any>(null);
    const [state, setState] = useState<any>(null);
    const [players, setPlayers] = useState<any[]>([]);
    const [tickets, setTickets] = useState<any[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // Initial auth check
    useEffect(() => {
        if (!auth || !auth.roomCode) {
            nav("/");
            return;
        }

        let cleanup: (() => void) | undefined;
        (async () => {
            const s = await getSocket();
            setSocket(s);

            const onRoomState = (st: any) => {
                setState(st);
                setPlayers(st.players ?? []);
                setTickets(st.tickets ?? []);
            };
            const onPlayersUpdate = (ps: any[]) => setPlayers(ps);
            const onTicketUpdate = (ts: any[]) => setTickets(ts);
            const onGameState = (g: any) => setState((prev: any) => ({ ...prev, game: g }));
            const onActionError = (e: any) => toast.error(e?.message ?? "Error");

            s.on("room_state", onRoomState);
            s.on("players_update", onPlayersUpdate);
            s.on("ticket_update", onTicketUpdate);
            s.on("game_state", onGameState);
            s.on("action_error", onActionError);

            cleanup = () => {
                s.off("room_state", onRoomState);
                s.off("players_update", onPlayersUpdate);
                s.off("ticket_update", onTicketUpdate);
                s.off("game_state", onGameState);
                s.off("action_error", onActionError);
            };

            s.emit("set_activity_status", { status: "SELECTING_TICKET" });
            s.emit("join_room", { roomCode: auth.roomCode });
        })();

        return () => {
            if (cleanup) cleanup();
        }
    }, [nav, auth?.roomCode]);

    const meLocked = state?.me?.lockedTicketId ?? null;
    const gameStarted = !!state?.game?.startedAt;
    const meRole = state?.me?.role ?? "PLAYER";

    // Auto-redirect to game if started and user is ready
    useEffect(() => {
        if (gameStarted && meLocked) {
            nav("/game");
        }
    }, [gameStarted, meLocked, nav]);

    const selectedTicket = useMemo(() => {
        const id = selectedId ?? meLocked;
        return tickets.find((t: any) => t.id === id) ?? null;
    }, [tickets, selectedId, meLocked]);

    const drawnSet = useMemo(() => new Set<number>((state?.game?.drawnNumbers ?? []) as number[]), [state]);

    // Derived Status
    const statusText = (gameStarted && drawnSet.size > 0) ? "Trò chơi đã bắt đầu" : (meLocked ? "Đã chọn vé - Chờ bắt đầu" : "Vui lòng chọn vé");
    const statusColor = (gameStarted && drawnSet.size > 0) ? "text-blue-600 bg-blue-50" : (meLocked ? "text-kido-green-600 bg-kido-green-50" : "text-amber-600 bg-amber-50");

    const handleLogout = () => {
        clearAuth();
        nav("/login");
    }

    if (!state?.room) return <div className="h-screen w-full flex items-center justify-center bg-neutral-50 text-neutral-400">Đang tải...</div>;

    return (
        <div className={`h-screen w-screen flex flex-col overflow-hidden transition-colors duration-700 ease-in-out ${preset} relative`}>
            {/* Background handled by AppShell/Antigravity */}

            <div className="w-full max-w-[1920px] mx-auto px-4 md:px-6 relative z-10 flex flex-col h-full min-h-0">
                {/* Header */}
                <div className="shrink-0 mt-4 md:mt-6">
                    <TopBar
                        roomCode={state.room.code}
                    />
                </div>

                <div className="flex-1 overflow-hidden py-6">
                    <div className="grid grid-cols-1 lg:grid-cols-12 xl:grid-cols-12 gap-6 h-full">

                        {/* LEFT: Room & Players Panel (Hidden on LG, Visible on XL+)  */}
                        <div className="hidden xl:flex xl:col-span-3 flex-col gap-4 h-full overflow-hidden">
                            <RoomPlayersPanel
                                roomCode={state.room.code}
                                players={players}
                                maxPlayers={state.room.settings?.maxPlayers || 50}
                            />
                        </div>

                        {/* CENTER: Ticket List (9 cols on LG, 6 cols on XL) */}
                        <div className="lg:col-span-8 xl:col-span-6 flex flex-col gap-4 h-full overflow-hidden">
                            <Card className="flex-1 flex flex-col bg-white/80 backdrop-blur-xl border-white shadow-xl overflow-hidden">
                                <CardHeader className="pb-2 border-b border-neutral-100 bg-white/50">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="text-xl text-neutral-800">Chọn Vé Lô Tô</CardTitle>
                                            <CardDescription>Chọn một tấm vé may mắn của bạn cho lượt chơi này</CardDescription>
                                        </div>
                                        <div className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${statusColor}`}>
                                            {statusText}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar bg-neutral-50/50">
                                    {tickets && tickets.length > 0 ? (
                                        <TicketGrid
                                            tickets={tickets}
                                            selectedId={selectedId ?? meLocked}
                                            onSelect={(id) => !meLocked && (!gameStarted || drawnSet.size === 0) && setSelectedId(id)}
                                        />
                                    ) : (
                                        <div className="h-full flex flex-col items-center justify-center text-neutral-400 gap-2">
                                            <span className="text-4xl">🎟️</span>
                                            <span>Không tìm thấy vé nào</span>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        {/* RIGHT: Actions (4 cols on LG, 3 cols on XL) */}
                        <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6 h-full overflow-hidden">

                            {/* Action Panel */}
                            <Card className="bg-white/90 backdrop-blur-xl border-white shadow-lg shrink-0">
                                <CardHeader className="bg-gradient-to-r from-kido-red-50 to-white pb-3 border-b border-kido-red-100">
                                    <CardTitle className="text-kido-red-600 flex items-center gap-2">
                                        <span>🎮</span> Bảng Điều Khiển
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="pt-5 space-y-4">
                                    {!meLocked ? (
                                        <>
                                            <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100 text-sm text-neutral-600 leading-relaxed text-center">
                                                {selectedId
                                                    ? <span className="font-medium text-neutral-900">Vé #{selectedId} đang chọn.</span>
                                                    : "Hãy chọn một vé từ danh sách bên trái."}
                                            </div>
                                            <Button
                                                variant="primary"
                                                size="lg"
                                                className="w-full text-lg shadow-kido-red-200/50"
                                                disabled={!selectedId}
                                                onClick={() => {
                                                    if (!socket || !selectedId) return;
                                                    socket.emit("lock_ticket", { ticketId: selectedId, requestId: crypto.randomUUID() });
                                                }}
                                            >
                                                🔒 Xác Nhận Khóa Vé
                                            </Button>
                                        </>
                                    ) : (
                                        <div className="space-y-4">
                                            <div className="p-4 bg-kido-green-50 border border-kido-green-100 rounded-xl text-center">
                                                <div className="text-kido-green-700 font-bold text-lg mb-1">🎉 Đã Sẵn Sàng!</div>
                                                <div className="text-xs text-kido-green-600 font-medium">Chờ chủ phòng bắt đầu game.</div>
                                            </div>

                                            <Button
                                                variant="outline"
                                                className="w-full hover:bg-neutral-50 hover:text-neutral-900 border-neutral-200 text-neutral-500"
                                                disabled={gameStarted && drawnSet.size > 0}
                                                onClick={() => {
                                                    if (!socket) return;
                                                    socket.emit("unlock_ticket", { requestId: crypto.randomUUID() });
                                                }}
                                            >
                                                🔓 Chọn lại vé khác
                                            </Button>
                                        </div>
                                    )}

                                    {/* Admin Controls */}
                                    {meRole === "ADMIN" && (
                                        <div className="pt-4 border-t border-dashed border-neutral-200 mt-2 space-y-2">
                                            <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest text-center mb-2">Admin Zone</p>
                                            {!gameStarted ? (
                                                <Button
                                                    className="w-full bg-neutral-900 text-white hover:bg-neutral-800 shadow-md"
                                                    onClick={() => {
                                                        if (confirm("Bạn có chắc chắn muốn bắt đầu game?")) {
                                                            socket.emit("start_game", { requestId: crypto.randomUUID() });
                                                        }
                                                    }}
                                                >
                                                    ▶ Bắt Đầu Ngay
                                                </Button>
                                            ) : (
                                                <Button
                                                    className="w-full bg-kido-blue-600 hover:bg-kido-blue-700 text-white shadow-md"
                                                    onClick={() => nav("/game")}
                                                >
                                                    ➡ Vào Game (Đang chạy)
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Ticket Preview (Mini) */}
                            {selectedTicket && (
                                <Card className="bg-white/80 border-white shadow-sm shrink-0 hidden md:block">
                                    <CardHeader className="py-2 px-4 border-b border-neutral-100">
                                        <CardTitle className="text-sm font-medium text-neutral-500">Xem trước</CardTitle>
                                    </CardHeader>
                                    <div className="p-4 flex justify-center">
                                        <div className="scale-75 origin-center">
                                            <TicketPreview data={selectedTicket.data} drawn={drawnSet} />
                                        </div>
                                    </div>
                                </Card>
                            )}

                            {/* Players List (Visible only on LG, Hidden on XL since it's on the left) */}
                            <Card className="flex-1 bg-white/80 backdrop-blur-xl border-white shadow-sm overflow-hidden flex xl:hidden flex-col">
                                <CardHeader className="py-3 px-4 bg-neutral-50/50 border-b border-neutral-100">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-sm font-bold text-neutral-700">Người chơi</CardTitle>
                                        <span className="text-xs bg-neutral-200 text-neutral-700 px-2 py-0.5 rounded-full font-bold">{players.length}</span>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0 overflow-y-auto custom-scrollbar flex-1">
                                    <div className="p-3">
                                        <PlayersList players={players} />
                                    </div>
                                </CardContent>
                            </Card>

                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Footer Action */}
            {!meLocked && (
                <div className="lg:hidden fixed bottom-0 left-0 right-0 p-4 bg-white/95 backdrop-blur border-t border-neutral-200 z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
                    <Button
                        variant="primary"
                        className="w-full text-lg shadow-lg"
                        disabled={!selectedId}
                        onClick={() => {
                            if (!socket || !selectedId) return;
                            socket.emit("lock_ticket", { ticketId: selectedId, requestId: crypto.randomUUID() });
                        }}
                    >
                        {selectedId ? `Khóa Vé #${selectedId}` : "Chọn vé để tiếp tục"}
                    </Button>
                </div>
            )}
        </div>
    );
}
