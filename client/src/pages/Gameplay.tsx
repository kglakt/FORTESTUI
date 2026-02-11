import { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { readAuth } from "../lib/auth";
import { getSocket } from "../lib/socket";

// Components
import { Button } from "../components/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { NumberChip } from "../components/NumberChip";
import { TicketPreview } from "../components/TicketGrid";
// import { DrawPanel } from "../components/DrawPanel";
// import { HistoryChips } from "../components/HistoryChips"; // Removed
import { ConfettiBurst } from "../components/ConfettiBurst";
import { ChatWidget } from "../components/ChatWidget";
import { LeaderboardPanel } from "../components/LeaderboardPanel";
import { ControlBoard } from "../components/ControlBoard";
import { TopBar } from "../components/TopBar";
import { useLobbyBackground } from "../components/Lobby/BackgroundContext";
import { LobbyFooter } from "../components/Lobby/LobbyFooter";

export default function Gameplay() {
    const nav = useNavigate();
    const auth = readAuth();
    const { preset } = useLobbyBackground();


    const [socket, setSocket] = useState<any>(null);
    const [state, setState] = useState<any>(null);
    const [players, setPlayers] = useState<any[]>([]);
    const [tickets, setTickets] = useState<any[]>([]);
    const [game, setGame] = useState<any>(null);
    const [chat, setChat] = useState<any[]>([]);

    // UI State
    const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);

    // Alert / Modals
    const [winnerModal, setWinnerModal] = useState<any>(null);
    const [globalSuspense, setGlobalSuspense] = useState<any[]>([]);
    const acknowledgedRef = useRef<Set<string>>(new Set());
    const [transferTarget, setTransferTarget] = useState<any>(null);

    useEffect(() => {
        if (!auth) {
            nav("/login");
            return;
        }

        let mounted = true;
        let socketCleanup: (() => void) | null = null;

        (async () => {
            const s = await getSocket();
            // Race condition check: if component unmounted while waiting for socket, stop here
            if (!mounted) return;

            setSocket(s);

            const onRoomState = (st: any) => {
                setState(st);
                setPlayers(st.players ?? []);
                setTickets(st.tickets ?? []);
                setGame(st.game ?? null);
                setChat(st.chat ?? []);
            };
            const onPlayersUpdate = (ps: any[]) => setPlayers(ps);
            const onTicketUpdate = (ts: any[]) => setTickets(ts);
            const onGameState = (g: any) => setGame(g);
            const onActionError = (e: any) => {
                // Deduplicate error toasts
                const errorId = e?.code === "cooldown" ? "chat-cooldown" : "action-error";
                toast.error(e?.message ?? "Error", { id: errorId });
            };

            // Deduplicate winner modal updates if identical
            const onWinnerAnnounce = (w: any) => setWinnerModal(w);
            const onGameEnded = (w: any) => setWinnerModal(w);

            const onBingoResult = (r: any) => {
                if (r.ok) toast.success("Bingo hợp lệ! Chúc mừng!", { id: "bingo-result-success" });
                else toast.error("Bingo không hợp lệ. Kiểm tra lại nhé!", { id: "bingo-result-error" });
            };

            const onMessageNew = (m: any) => setChat(prev => {
                if (prev.some((x: any) => x.id === m.id)) return prev;
                return [...prev, m];
            });
            const onSystemMessage = (m: any) => setChat(prev => {
                if (prev.some((x: any) => x.id === m.id)) return prev;
                // If ID is missing, try to dedup by content + roughly same time? 
                // Using simple content dedup for last message if no ID
                if (!m.id && prev.length > 0) {
                    const last = prev[prev.length - 1];
                    if (last.content === m.content && last.type === 'SYSTEM' && (msgTimeDiff(last, m) < 2000)) return prev;
                }
                return [...prev, m];
            });

            const onRoomUpdate = (roomData: any) => {
                setState((prev: any) => ({ ...prev, room: roomData }));
            };
            const onRoomCancelled = (reason: any) => {
                toast.error(reason?.reason || "Phòng đã bị hủy", { id: "room-cancelled" });
                nav("/");
            };
            const onSuspenseAlert = (alerts: any[]) => {
                if (!alerts || alerts.length === 0) {
                    setGlobalSuspense([]);
                    acknowledgedRef.current.clear();
                    return;
                }
                const hasNew = alerts.some((a: any) => {
                    const key = a.row !== undefined ? `${a.username}|row:${a.row}` : `${a.username}|${a.waiting}`;
                    return !acknowledgedRef.current.has(key);
                });
                if (hasNew) {
                    setGlobalSuspense(alerts);
                } else {
                    setGlobalSuspense(prev => {
                        if (prev.length > 0) return alerts;
                        return prev;
                    });
                }
            };

            const onHostTransferred = (data: any) => {
                toast.success(`👑 Quyền chủ phòng đã chuyển cho ${data.newHostName}`, { id: "host-transfer" });
            };

            s.on("room_state", onRoomState);
            s.on("room_update", onRoomUpdate);
            s.on("players_update", onPlayersUpdate);
            s.on("ticket_update", onTicketUpdate);
            s.on("game_state", onGameState);
            s.on("action_error", onActionError);
            s.on("winner_announce", onWinnerAnnounce);
            s.on("game_ended", onGameEnded);
            s.on("bingo_result", onBingoResult);
            s.on("message_new", onMessageNew);
            s.on("system_message", onSystemMessage);
            s.on("room_cancelled", onRoomCancelled);
            s.on("suspense_alert", onSuspenseAlert);
            s.on("host_transferred", onHostTransferred);

            socketCleanup = () => {
                s.off("room_state", onRoomState);
                s.off("room_update", onRoomUpdate);
                s.off("players_update", onPlayersUpdate);
                s.off("ticket_update", onTicketUpdate);
                s.off("game_state", onGameState);
                s.off("action_error", onActionError);
                s.off("winner_announce", onWinnerAnnounce);
                s.off("game_ended", onGameEnded);
                s.off("bingo_result", onBingoResult);
                s.off("message_new", onMessageNew);
                s.off("system_message", onSystemMessage);
                s.off("room_cancelled", onRoomCancelled);
                s.off("suspense_alert", onSuspenseAlert);
                s.off("host_transferred", onHostTransferred);
            };

            if (auth.roomCode) s.emit("join_room", { roomCode: auth.roomCode });
        })();

        return () => {
            mounted = false;
            if (socketCleanup) socketCleanup();
        }
    }, []);

    // Helper for fuzzy time diff (assumes m has createdAt or similar, otherwise ignores)
    const msgTimeDiff = (m1: any, m2: any) => {
        const t1 = new Date(m1.createdAt || Date.now()).getTime();
        const t2 = new Date(m2.createdAt || Date.now()).getTime();
        return Math.abs(t1 - t2);
    }

    // Derived Logic
    // Find "me" in the players list to ensure we have the latest status
    // state.me might be stale if only players_update was received
    const meInList = useMemo(() => players.find(p => p.username === auth?.user?.username), [players, auth]);

    // Fallback to state.me if meInList not found (e.g. initial load or error)
    // Note: state.me has {role, lockedTicketId, status}, players has {user: {username...}, role, activityStatus...}
    const meRole = meInList?.role ?? state?.me?.role ?? "PLAYER";
    const isAdmin = meRole === "ADMIN";

    // Ticket Logic
    const myTicketId = meInList?.lockedTicketId ?? state?.me?.lockedTicketId;
    const myTicket = useMemo(() => tickets.find(t => t.id === myTicketId), [tickets, myTicketId]);
    const drawnNumbers = useMemo(() => game?.drawnNumbers ?? [], [game]);
    const drawnSet = useMemo(() => new Set<number>(drawnNumbers), [drawnNumbers]);
    const lastDrawn = drawnNumbers.length > 0 ? drawnNumbers[drawnNumbers.length - 1] : null;

    // derived
    const isIntermission = state?.room?.status === "INTERMISSION";
    const meStatus = meInList?.activityStatus ?? state?.me?.activityStatus;
    const isReady = meStatus === "TICKET_LOCKED_WAITING";

    // View Mode for Admin (Dashboard vs My Ticket)
    const [adminViewMode, setAdminViewMode] = useState<"dashboard" | "ticket">("dashboard");

    // Admin Controls
    const handleDraw = () => {
        if (!socket) return;
        socket.emit("draw_number", { requestId: crypto.randomUUID() });
    };

    const handleBingo = () => {
        if (!socket) return;
        socket.emit("claim_bingo", { requestId: crypto.randomUUID() });
    };

    const handleReady = () => {
        if (!socket) return;
        socket.emit("player_ready", { requestId: crypto.randomUUID() });
        toast.success("Đã báo sẵn sàng!");
    };

    const handleStartGame = () => {
        if (!socket) return;
        socket.emit("start_game", { requestId: crypto.randomUUID() });
        toast.success("Đang bắt đầu trò chơi...");
    };

    const handleTransferHost = (targetUserId: string) => {
        if (!socket) return;
        socket.emit("transfer_host", { newHostUserId: targetUserId, requestId: crypto.randomUUID() });
        setTransferTarget(null);
        toast.success("Đang chuyển quyền chủ phòng...", { id: "transfer-host" });
    };

    const handleCloseSuspense = () => {
        globalSuspense.forEach((a: any) => {
            const key = a.row !== undefined ? `${a.username}|row:${a.row}` : `${a.username}|${a.waiting}`;
            acknowledgedRef.current.add(key);
        });
        setGlobalSuspense([]);
    };

    // Group suspense alerts by username
    const groupedSuspense = globalSuspense.reduce((acc: any, alert: any) => {
        const username = alert.username || "Unknown";
        if (!acc[username]) {
            acc[username] = {
                username,
                waitingNumbers: []
            };
        }
        if (!acc[username].waitingNumbers.includes(alert.waiting)) {
            acc[username].waitingNumbers.push(alert.waiting);
        }
        return acc;
    }, {});
    const suspenseList = Object.values(groupedSuspense) as { username: string, waitingNumbers: (string | number)[] }[];

    return (
        <div className={`flex flex-col h-[100dvh] w-full overflow-hidden font-sans text-neutral-900 transition-colors duration-700 ease-in-out ${preset}`}>
            {/* Header Layer */}
            <div className="flex-none z-50 relative">
                <TopBar roomCode={auth?.roomCode} />
            </div>

            {/* Content Area */}
            <div className="flex flex-1 w-full overflow-hidden relative">
                {/* LEFT: Control Board (Desktop) */}
                <div className="hidden lg:flex lg:w-80 xl:w-96 2xl:w-[420px] shrink-0 h-full z-30 relative shadow-xl flex-col bg-white/90 backdrop-blur-md border-r border-neutral-200 transition-all duration-500 ease-in-out">
                    <ControlBoard
                        roomName={state?.room?.name || "Lô Tô"}
                        roomCode={auth?.roomCode || ""}
                        status={state?.room?.status || "WAITING"}
                        onlineCount={players.length}
                        history={drawnNumbers}
                        isAdmin={isAdmin}
                        isDrawing={game?.isDrawing}
                        onDraw={handleDraw}
                        onReset={() => socket?.emit("reset_game", { requestId: crypto.randomUUID() })}
                        onCancel={() => socket?.emit("cancel_room", { requestId: crypto.randomUUID() })}
                        currentNumber={lastDrawn}
                    />
                </div>

                {/* CENTER: Game Area */}
                <div className="flex-1 h-full relative flex flex-col min-w-0 z-10 bg-transparent">

                    {/* Suspense Alert Banner - ngang, gọn, không đè lên chat/control */}
                    {suspenseList.length > 0 && (
                        <div className="shrink-0 w-full px-2 pt-2 animate-in slide-in-from-top-2 fade-in duration-300 z-30">
                            <div className="bg-yellow-50/95 backdrop-blur-md border-2 border-yellow-400 rounded-2xl shadow-lg px-3 py-2 max-w-3xl mx-auto">
                                <div className="flex items-center gap-3">
                                    {/* Icon + Title */}
                                    <div className="flex items-center gap-2 shrink-0">
                                        <div className="w-7 h-7 bg-yellow-200 rounded-full flex items-center justify-center text-sm animate-pulse">🔥</div>
                                        <div className="flex flex-col leading-tight">
                                            <span className="text-xs font-black uppercase text-yellow-700">CÓ BIẾN!</span>
                                            <span className="text-[9px] font-bold text-yellow-600/70">{suspenseList.length} người chờ kinh</span>
                                        </div>
                                    </div>

                                    {/* Player chips - scrollable horizontal */}
                                    <div className="flex-1 flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0">
                                        {suspenseList.map((userAlert, idx) => (
                                            <div key={idx} className="flex items-center gap-1.5 bg-white/80 border border-yellow-200 rounded-xl px-2.5 py-1.5 shadow-sm shrink-0">
                                                <div className="w-6 h-6 rounded-full bg-yellow-100 flex items-center justify-center text-[10px] font-black text-yellow-800 border border-yellow-200 shrink-0">
                                                    {userAlert.username.charAt(0).toUpperCase()}
                                                </div>
                                                <span className="font-bold text-xs text-neutral-800 truncate max-w-[80px]">{userAlert.username}</span>
                                                <div className="flex gap-0.5">
                                                    {userAlert.waitingNumbers.map((num, nIdx) => (
                                                        <span key={nIdx} className="text-red-600 font-black text-[10px] bg-red-50 px-1 py-0.5 rounded border border-red-200">{num}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Close */}
                                    <button onClick={handleCloseSuspense} className="w-6 h-6 rounded-full bg-yellow-200/80 text-yellow-700 hover:bg-yellow-300 flex items-center justify-center text-xs font-bold transition-colors shrink-0">✕</button>
                                </div>
                            </div>
                        </div>
                    )}

                    <main className="flex-1 overflow-hidden relative flex flex-col">
                        <div className="flex flex-col items-center w-full max-w-4xl mx-auto h-full p-1 lg:p-2">
                            {/* Wrapper to center content vertically if short */}
                            <div className="flex-1 w-full flex flex-col items-center justify-center min-h-0">

                                {/* Content Logic */}
                                <div className="flex-1 w-full flex flex-col items-center">
                                    {isIntermission ? (
                                        <div className="w-full h-full flex flex-col relative z-20">

                                            {/* Player New Game Decision (Inline instead of Modal) */}
                                            {!isReady && !isAdmin && (
                                                <div className="mb-6 w-full max-w-lg mx-auto animate-in slide-in-from-top-4 fade-in duration-500">
                                                    <div className="bg-white/90 backdrop-blur-md rounded-[2rem] p-6 shadow-2xl border border-white ring-4 ring-neutral-100 flex flex-col items-center text-center">
                                                        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-3xl mb-4 shadow-sm animate-bounce">🔄</div>
                                                        <h2 className="text-2xl font-black text-neutral-900 mb-2 uppercase tracking-tight">Ván đấu mới!</h2>
                                                        <p className="text-neutral-500 mb-6 font-medium text-sm px-4">Chủ phòng đã reset. Giữ vé cũ để chơi tiếp hoặc chọn vé mới để đổi vận?</p>

                                                        <div className="flex gap-3 w-full">
                                                            {!myTicket ? (
                                                                <Button size="xl" className="flex-1 h-14 rounded-xl bg-neutral-900 text-white shadow-xl hover:scale-[1.02] transition-transform" onClick={() => nav("/tickets")}>
                                                                    Chọn Vé Ngay
                                                                </Button>
                                                            ) : (
                                                                <>
                                                                    <Button variant="outline" size="xl" className="flex-1 h-16 rounded-xl border-2 hover:bg-neutral-50 flex flex-col gap-0 items-center justify-center" onClick={() => nav("/tickets")}>
                                                                        <span className="font-bold text-neutral-900">Đổi Vé</span>
                                                                        <span className="text-[10px] font-medium text-neutral-400">Chọn lại số</span>
                                                                    </Button>
                                                                    <Button
                                                                        size="xl"
                                                                        className="flex-1 h-16 rounded-xl font-bold text-lg shadow-xl shadow-blue-200 bg-blue-600 hover:bg-blue-700 text-white flex flex-col gap-0 items-center justify-center hover:-translate-y-1 transition-transform"
                                                                        onClick={handleReady}
                                                                    >
                                                                        <span>Sẵn Sàng</span>
                                                                        <span className="text-[10px] font-medium text-blue-200 font-normal">Giữ vé cũ</span>
                                                                    </Button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="text-center mb-6">
                                                <h2 className="text-2xl font-black text-neutral-800 uppercase tracking-tight">Trạng Thái Người Chơi</h2>
                                                <p className="text-neutral-500 text-sm font-bold">Chờ mọi người sẵn sàng...</p>
                                            </div>

                                            {/* Admin Controls during Intermission */}
                                            {isAdmin && (
                                                <div className="mb-6 w-full max-w-lg mx-auto bg-white/80 backdrop-blur rounded-3xl p-6 shadow-xl border-4 border-white">
                                                    <div className="flex justify-between items-center mb-4">
                                                        <div className="flex flex-col">
                                                            <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Sẵn sàng</span>
                                                            <span className="text-2xl font-black text-green-600">
                                                                {players.filter(p => p.activityStatus === "TICKET_LOCKED_WAITING").length}
                                                                <span className="text-neutral-300 text-lg">/{players.length}</span>
                                                            </span>
                                                        </div>
                                                        {!isReady ? (
                                                            <Button variant="outline" onClick={() => nav("/tickets")}>Chọn Vé (Nếu chơi)</Button>
                                                        ) : (
                                                            <span className="text-green-600 font-bold flex items-center gap-1">✓ Bạn đã sẵn sàng</span>
                                                        )}
                                                    </div>
                                                    <Button
                                                        size="xl"
                                                        className="w-full h-16 text-xl font-black uppercase tracking-wider bg-neutral-900 hover:bg-black text-white shadow-lg shadow-neutral-300"
                                                        onClick={handleStartGame}
                                                    >
                                                        Bắt Đầu Trò Chơi
                                                    </Button>
                                                    <p className="text-[10px] text-center text-neutral-400 mt-2 font-bold">Chỉ bắt đầu khi đủ người chơi</p>
                                                </div>
                                            )}

                                            <div className="flex-1 overflow-y-auto custom-scrollbar px-2">
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-3 pb-20">
                                                    {players.map((p: any) => {
                                                        const pReady = p.activityStatus === "TICKET_LOCKED_WAITING";
                                                        const username = p.user?.username || p.username || "Unknown";
                                                        const displayName = p.user?.displayName || p.displayName || username;

                                                        const avatar = p.user?.avatar;
                                                        const isUrl = avatar && (avatar.startsWith("http") || avatar.startsWith("/") || avatar.startsWith("data:"));
                                                        const initial = (displayName || username)[0]?.toUpperCase() || "?";

                                                        return (
                                                            <div key={p.id || p.user?.id} className={`flex items-center justify-between p-3 rounded-2xl border ${pReady ? 'bg-green-50 border-green-200' : 'bg-white border-neutral-100'}`}>
                                                                <div className="flex items-center gap-3">
                                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold overflow-hidden relative shrink-0 ${pReady ? 'bg-green-200 text-green-800' : 'bg-neutral-100 text-neutral-500'}`}>
                                                                        <span className="absolute inset-0 flex items-center justify-center z-0">
                                                                            {!isUrl ? (avatar || initial) : initial}
                                                                        </span>
                                                                        {isUrl && (
                                                                            <img
                                                                                src={avatar}
                                                                                alt={displayName}
                                                                                className="w-full h-full object-cover relative z-10"
                                                                                onError={(e) => e.currentTarget.style.display = 'none'}
                                                                            />
                                                                        )}
                                                                    </div>
                                                                    <div className="flex flex-col">
                                                                        <span className="font-bold text-neutral-900">{displayName}</span>
                                                                        <span className="text-xs font-medium opacity-60">{pReady ? 'Đã sẵn sàng' : 'Đang chọn vé...'}</span>
                                                                    </div>
                                                                </div>
                                                                {pReady && <span className="text-green-600 text-xl">✓</span>}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex flex-col h-full justify-between gap-1 sm:gap-2">

                                                {/* My Ticket */}
                                                <div className="flex-1 w-full flex items-center justify-center min-h-0 py-2 sm:py-4 overflow-y-auto overflow-x-hidden custom-scrollbar">
                                                    {myTicket ? (
                                                        <div className="w-full max-w-[380px] lg:max-w-md scale-90 flex flex-col items-center">
                                                            <div className="transform transition hover:scale-[1.01] duration-300 w-full mb-4">
                                                                <div className="bg-white p-2 rounded-[2rem] shadow-2xl shadow-neutral-200/50 border border-neutral-100 ring-4 ring-neutral-50/50">
                                                                    <TicketPreview data={myTicket.data} drawn={drawnSet} />
                                                                </div>
                                                            </div>
                                                            <div className="shrink-0 pb-4">
                                                                <Button
                                                                    size="xl"
                                                                    className="rounded-full h-16 px-16 text-2xl font-black tracking-[0.2em] bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-xl shadow-red-600/30 hover:shadow-2xl hover:shadow-red-600/40 hover:-translate-y-1 transition-all duration-300 active:scale-95 animate-pulse-slow ring-4 ring-red-100"
                                                                    onClick={handleBingo}
                                                                >
                                                                    KINH!
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center p-8 bg-neutral-50/50 rounded-3xl border border-dashed border-neutral-200">
                                                            {isAdmin ? (
                                                                <div className="space-y-4">
                                                                    <p className="text-neutral-400">Admin Mode Dashboard</p>
                                                                    <Button onClick={() => setAdminViewMode("dashboard")}>Xem Leaderboard</Button>
                                                                </div>
                                                            ) : (
                                                                <div className="space-y-4">
                                                                    <p className="text-neutral-400 mb-4">Bạn chưa chọn vé nào!</p>
                                                                    <Button onClick={() => nav("/tickets")}>Chọn vé ngay</Button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div> {/* End inner wrapper */}
                        </div> {/* End padding container */}
                    </main>

                    {/* Fixed Footer */}
                    <div className="flex-none p-4 w-full flex justify-center border-t border-neutral-200/30 bg-white/30 backdrop-blur-sm z-20">
                        <LobbyFooter className="border-none shadow-none bg-transparent p-0 m-0 w-auto" />
                    </div>
                </div>

                {/* RIGHT: Chat & Players (Desktop) */}
                <div className="hidden lg:flex lg:w-96 xl:w-[450px] 2xl:w-[500px] shrink-0 h-full border-l border-neutral-200 bg-white/90 backdrop-blur-md z-20 flex-col transition-all duration-500 ease-in-out">

                    {/* 1. Khu vực Chat - Chiếm 70% chiều cao */}
                    <div className="h-[70%] border-b border-neutral-200 relative">
                        <ChatWidget
                            socket={socket}
                            messages={chat}
                            className="h-full border-none shadow-none rounded-none bg-transparent"
                        />
                    </div>

                    {/* 2. Khu vực Danh sách người chơi - Chiếm 30% còn lại */}
                    <div className="h-[30%] flex flex-col min-h-0 bg-neutral-50/50">
                        {/* Tiêu đề danh sách (Cố định, không cuộn) */}
                        <div className="p-3 border-b border-neutral-200 bg-white/50 flex justify-between items-center shadow-sm z-10 shrink-0">
                            <span className="font-black text-xs uppercase tracking-wider text-neutral-500">
                                Người Chơi ({players.length})
                            </span>
                        </div>

                        {/* Danh sách người chơi (Có nút cuộn riêng biệt) */}
                        <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar p-2 space-y-2">
                            {players.map((p: any) => {
                                const username = p.user?.username || "Unknown";
                                const displayName = p.user?.displayName || username;
                                const status = p.activityStatus;

                                // Giữ nguyên logic hiển thị màu sắc và status cũ của bạn...
                                let statusText = "Đang xem";
                                let statusColor = "text-neutral-400 bg-neutral-100";
                                if (status === "IN_LOBBY") { statusText = "Đang xem"; statusColor = "text-neutral-500 bg-neutral-100"; }
                                else if (status === "SELECTING_TICKET") { statusText = "Chọn vé"; statusColor = "text-orange-600 bg-orange-50 border-orange-100"; }
                                else if (status === "TICKET_LOCKED_WAITING") { statusText = "Sẵn sàng"; statusColor = "text-green-600 bg-green-50 border-green-100"; }
                                else if (status === "IN_GAME") { statusText = "Đang chơi"; statusColor = "text-blue-600 bg-blue-50 border-blue-100"; }
                                else if (status === "CLAIMED_BINGO") { statusText = "KINH!"; statusColor = "text-red-600 bg-red-50 border-red-100 font-black animate-pulse"; }
                                else if (status === "WINNER") { statusText = "THẮNG"; statusColor = "text-yellow-600 bg-yellow-50 border-yellow-100 font-black"; }

                                const avatar = p.user?.avatar;
                                const isUrl = avatar && (avatar.startsWith("http") || avatar.startsWith("/") || avatar.startsWith("data:"));
                                const initial = (displayName || username)[0]?.toUpperCase() || "?";

                                return (
                                    <div key={p.user?.id || p.id} className="flex items-center gap-2 p-2 bg-white rounded-xl border border-neutral-100 shadow-sm">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold overflow-hidden relative shrink-0 ${status === 'TICKET_LOCKED_WAITING' || status === 'IN_GAME' ? 'bg-blue-100 text-blue-700' : 'bg-neutral-100 text-neutral-500'}`}>
                                            {/* Base Layer: Initials or Emoji */}
                                            <span className="absolute inset-0 flex items-center justify-center z-0">
                                                {!isUrl ? (avatar || initial) : initial}
                                            </span>

                                            {/* Image Layer: Only if looks like URL */}
                                            {isUrl && (
                                                <img
                                                    src={avatar}
                                                    alt={displayName}
                                                    className="w-full h-full object-cover relative z-10"
                                                    onError={(e) => e.currentTarget.style.display = 'none'}
                                                />
                                            )}
                                        </div>
                                        <div className="flex flex-col flex-1 min-w-0">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold text-neutral-800 truncate block max-w-[90px]" title={displayName}>{displayName}</span>
                                                <span className={`text-[9px] px-1.5 py-0.5 rounded border ${statusColor} whitespace-nowrap`}>
                                                    {statusText}
                                                </span>
                                            </div>
                                            {/* Optional: Show role if admin */}
                                            {p.role === "ADMIN" && <span className="text-[8px] text-kido-red-600 font-bold uppercase">Quản Trị Viên</span>}
                                            {/* Transfer Host Button - only visible to admin, for non-admin players */}
                                            {isAdmin && p.role !== "ADMIN" && (
                                                <button
                                                    onClick={() => setTransferTarget(p)}
                                                    className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 hover:text-amber-800 transition-colors font-bold mt-0.5"
                                                    title={`Chuyển host cho ${p.user?.displayName || p.user?.username}`}
                                                >
                                                    👑 Chuyển host
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

            </div>

            {/* Mobile Chat Drawer */}
            <div className={`
                fixed inset-y-0 right-0 w-80 bg-white shadow-2xl transform transition-transform duration-300 z-[60] lg:hidden
                ${isMobileChatOpen ? 'translate-x-0' : 'translate-x-full'}
            `}>
                <div className="h-full flex flex-col relative pt-12">
                    <button
                        onClick={() => setIsMobileChatOpen(false)}
                        className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-neutral-500 bg-neutral-100 rounded-full hover:bg-neutral-200 z-10"
                    >✕</button>
                    <ChatWidget socket={socket} messages={chat} className="h-full" />
                </div>
            </div>

            {/* Mobile Chat Toggle */}
            {!isMobileChatOpen && (
                <button
                    onClick={() => setIsMobileChatOpen(true)}
                    className="lg:hidden fixed bottom-6 right-6 w-14 h-14 bg-kido-red-600 rounded-full text-white shadow-xl flex items-center justify-center z-50 hover:bg-kido-red-700 transition active:scale-90"
                >
                    💬
                    {chat.length > 0 && <span className="absolute top-0 right-0 w-4 h-4 bg-yellow-400 rounded-full border-2 border-white animate-pulse"></span>}
                </button>
            )}

            {/* Modals & Alerts */}
            {winnerModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-white/90 backdrop-blur-sm p-4 animate-in fade-in zoom-in duration-300">
                    <div className="relative">
                        <ConfettiBurst active={true} />
                        <Card className="w-full max-w-lg bg-white shadow-2xl rounded-[3rem] p-10 text-center border-t-8 border-yellow-400 relative z-10">
                            <div className="text-8xl mb-6 animate-bounce">🏆</div>
                            <h2 className="text-4xl font-black text-neutral-900 mb-2 uppercase tracking-tighter">BINGO!</h2>
                            <p className="text-xl text-neutral-500 mb-8">
                                Xin chúc mừng <strong className="text-kido-red-600 text-3xl block mt-2">{winnerModal.displayName || winnerModal.username}</strong>
                            </p>
                            <Button size="xl" className="rounded-full px-12 bg-neutral-900 text-white hover:bg-black" onClick={() => setWinnerModal(null)}>
                                Đóng
                            </Button>
                        </Card>
                    </div>
                </div>
            )}

            {/* Transfer Host Confirmation Modal */}
            {transferTarget && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-8 text-center border border-neutral-200">
                        <div className="w-16 h-16 mx-auto rounded-full bg-amber-100 flex items-center justify-center text-3xl mb-4">👑</div>
                        <h3 className="text-xl font-black text-neutral-900 mb-2">Chuyển quyền chủ phòng?</h3>
                        <p className="text-sm text-neutral-500 mb-1">Bạn sắp chuyển quyền host cho:</p>
                        <p className="text-lg font-bold text-amber-700 mb-4">{transferTarget.user?.displayName || transferTarget.user?.username}</p>
                        <p className="text-xs text-neutral-400 mb-6 bg-neutral-50 rounded-xl p-3 border border-neutral-100">
                            ⚠️ Sau khi chuyển, bạn sẽ <strong>mất toàn bộ quyền quản trị</strong> và trở thành người chơi thường. Hành động này không thể hoàn tác.
                        </p>
                        <div className="space-y-3">
                            <button
                                onClick={() => handleTransferHost(transferTarget.user?.id)}
                                className="w-full h-12 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-xl shadow-lg shadow-amber-200 transition-all active:scale-95"
                            >
                                👑 Xác nhận chuyển host
                            </button>
                            <button
                                onClick={() => setTransferTarget(null)}
                                className="w-full h-10 bg-neutral-100 hover:bg-neutral-200 text-neutral-600 font-medium rounded-xl transition-colors"
                            >
                                Hủy bỏ
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
// Add simple CSS for custom scrollbar if not exists
