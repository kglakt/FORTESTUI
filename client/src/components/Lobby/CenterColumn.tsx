import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { setRoomCode as saveRoomCode } from "../../lib/auth";
import { useBauCuaSocket } from "../BauCua";
import toast from "react-hot-toast";

type GameMode = "loto" | "baucua";

export function CenterColumn({ socket, onJoin }: { socket: any, onJoin: (code: string) => void }) {
    const nav = useNavigate();
    const [gameMode, setGameMode] = useState<GameMode>("loto");
    const [joinCode, setJoinCode] = useState("");
    const [adminKey, setAdminKey] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    // Bầu Cua socket hook
    const {
        socket: bcSocket,
        isConnected: bcConnected,
        roomState: bcRoomState,
        error: bcError,
        createRoom: bcCreateRoom,
        joinRoom: bcJoinRoom,
    } = useBauCuaSocket();

    // Bầu Cua: navigate when room state received
    useEffect(() => {
        if (bcRoomState && gameMode === "baucua") {
            toast.success(`Đã vào phòng Bầu Cua ${bcRoomState.room.code}!`);
            nav(`/baucua/room?room=${bcRoomState.room.code}`);
        }
    }, [bcRoomState, gameMode, nav]);

    // Bầu Cua: show errors
    useEffect(() => {
        if (bcError && gameMode === "baucua") {
            toast.error(bcError);
            setIsLoading(false);
        }
    }, [bcError, gameMode]);

    // --- Lô Tô handlers ---
    const handleJoinLoto = async () => {
        if (!joinCode.trim()) return;
        setIsLoading(true);
        try {
            onJoin(joinCode.toUpperCase());
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateLoto = () => {
        const event = new CustomEvent("lobby-admin-login", { detail: "no-key-needed" });
        window.dispatchEvent(event);
    };

    // --- Bầu Cua handlers ---
    const [bcRoomName, setBcRoomName] = useState("Bầu Cua Vui Vẻ");
    const [showBcCreateForm, setShowBcCreateForm] = useState(false);

    const handleJoinBauCua = () => {
        if (!joinCode.trim()) {
            toast.error("Vui lòng nhập mã phòng");
            return;
        }
        setIsLoading(true);
        bcJoinRoom(joinCode.toUpperCase());
    };

    const handleCreateBauCua = () => {
        if (!bcRoomName.trim()) {
            toast.error("Vui lòng nhập tên phòng");
            return;
        }
        setIsLoading(true);
        bcCreateRoom(bcRoomName);
    };

    // Status tracking
    const handleFocus = () => {
        socket?.emit("user_status_update", "Đang nhập ID phòng");
    };
    const handleBlur = () => {
        socket?.emit("user_status_update", "Sảnh chờ");
    };

    // Unified handlers based on mode
    const handleJoin = gameMode === "loto" ? handleJoinLoto : handleJoinBauCua;
    const handleCreate = gameMode === "loto" ? handleCreateLoto : () => setShowBcCreateForm(true);

    const isLoto = gameMode === "loto";
    const gameName = isLoto ? "Lô Tô" : "Bầu Cua";
    const gameIcon = isLoto ? "🎱" : "🎲";

    return (
        <div className="space-y-6 w-full">
            {/* Game Mode Tabs */}
            <div className="grid grid-cols-2 gap-3">
                <button
                    onClick={() => { setGameMode("loto"); setJoinCode(""); setIsLoading(false); }}
                    className={`relative rounded-2xl p-5 text-center font-bold transition-all duration-300 border-2 shadow-lg
                        ${gameMode === "loto"
                            ? "bg-gradient-to-br from-yellow-400 to-orange-500 border-yellow-300 text-white scale-[1.02] shadow-orange-200/50 ring-4 ring-yellow-200/30"
                            : "bg-white/80 border-neutral-200 text-neutral-600 hover:border-orange-300 hover:bg-orange-50/50"}`}
                >
                    <div className="text-3xl mb-1">🎱</div>
                    <div className="text-lg font-black">Lô Tô</div>
                    {gameMode === "loto" && <div className="text-xs mt-1 opacity-80 font-medium">Đang chọn</div>}
                </button>
                <button
                    onClick={() => { setGameMode("baucua"); setJoinCode(""); setIsLoading(false); setShowBcCreateForm(false); }}
                    className={`relative rounded-2xl p-5 text-center font-bold transition-all duration-300 border-2 shadow-lg
                        ${gameMode === "baucua"
                            ? "bg-gradient-to-br from-red-500 to-pink-600 border-red-300 text-white scale-[1.02] shadow-red-200/50 ring-4 ring-red-200/30"
                            : "bg-white/80 border-neutral-200 text-neutral-600 hover:border-red-300 hover:bg-red-50/50"}`}
                >
                    <div className="text-3xl mb-1">🎲</div>
                    <div className="text-lg font-black">Bầu Cua</div>
                    {gameMode === "baucua" && <div className="text-xs mt-1 opacity-80 font-medium">Đang chọn</div>}
                </button>
            </div>

            {/* Join + Create Cards — content changes by game mode */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full items-stretch">
                {/* Card A: Join Room */}
                <Card className="flex flex-col h-full bg-white/90 border-white shadow-xl shadow-blue-900/5 hover:shadow-2xl transition-all duration-300 group hover:-translate-y-1">
                    <CardHeader className="pb-2">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform shadow-sm ${isLoto ? "bg-blue-50 text-blue-600" : "bg-blue-50 text-blue-600"}`}>
                            🎫
                        </div>
                        <CardTitle className="text-xl font-bold text-neutral-900">Tham gia phòng {gameName}</CardTitle>
                        <CardDescription className="text-base text-neutral-500 font-medium">Nhập mã phòng từ người tổ chức</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col justify-center py-6">
                        <Input
                            placeholder="MÃ PHÒNG (VD: A1B2)"
                            className="text-center text-xl font-black uppercase tracking-[0.2em] h-14 border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-blue-200 transition-all placeholder:font-bold placeholder:text-neutral-300 placeholder:tracking-normal"
                            maxLength={10}
                            value={joinCode}
                            onChange={e => setJoinCode(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && handleJoin()}
                            onFocus={handleFocus}
                            onBlur={handleBlur}
                        />
                    </CardContent>
                    <CardFooter className="pt-0">
                        <Button
                            className="w-full h-12 text-base font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 active:scale-95 transition-all"
                            onClick={handleJoin}
                            disabled={!joinCode || isLoading}
                        >
                            {isLoading ? "Đang vào..." : "Vào phòng ngay"}
                        </Button>
                    </CardFooter>
                </Card>

                {/* Card B: Create Room */}
                <Card className="flex flex-col h-full bg-white/90 border-white shadow-xl shadow-red-900/5 hover:shadow-2xl transition-all duration-300 group hover:-translate-y-1">
                    <CardHeader className="pb-2">
                        <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform shadow-sm">
                            👑
                        </div>
                        <CardTitle className="text-xl font-bold text-neutral-900">Tạo phòng {gameName}</CardTitle>
                        <CardDescription className="text-base text-neutral-500 font-medium">Tổ chức trò chơi cho bạn bè</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col justify-center px-6 py-6">
                        {/* Bầu Cua: inline create form */}
                        {gameMode === "baucua" && showBcCreateForm ? (
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <label className="text-sm font-semibold text-neutral-600">Tên phòng</label>
                                    <Input
                                        placeholder="Nhập tên phòng"
                                        value={bcRoomName}
                                        onChange={e => setBcRoomName(e.target.value)}
                                        maxLength={50}
                                        className="h-12"
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="outline" onClick={() => setShowBcCreateForm(false)} className="flex-1">Hủy</Button>
                                    <Button
                                        onClick={handleCreateBauCua}
                                        disabled={!bcRoomName.trim() || isLoading || !bcConnected}
                                        className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                                    >
                                        {isLoading ? "Đang tạo..." : "Xác nhận"}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <p className="text-center text-neutral-400 font-medium text-base leading-relaxed">
                                Tự tạo phòng chơi, tùy chỉnh luật lệ và làm Host cho mọi người!
                            </p>
                        )}
                    </CardContent>
                    <CardFooter className="pt-0">
                        {!(gameMode === "baucua" && showBcCreateForm) && (
                            <Button
                                className="w-full h-12 text-base font-bold bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/20 active:scale-95 transition-all"
                                onClick={handleCreate}
                            >
                                Tạo phòng ngay
                            </Button>
                        )}
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
