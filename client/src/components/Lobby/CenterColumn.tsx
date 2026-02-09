import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { setRoomCode as saveRoomCode } from "../../lib/auth";

export function CenterColumn({ socket, onJoin }: { socket: any, onJoin: (code: string) => void }) {
    const nav = useNavigate();
    const [joinCode, setJoinCode] = useState("");
    const [adminKey, setAdminKey] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleJoin = async () => {
        if (!joinCode.trim()) return;
        setIsLoading(true);
        try {
            // Socket emission is handled by parent or here if socket passed
            onJoin(joinCode.toUpperCase());
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    // Status tracking
    const handleFocus = () => {
        socket?.emit("user_status_update", "Đang nhập ID phòng");
    };

    const handleBlur = () => {
        socket?.emit("user_status_update", "Sảnh chờ");
    };

    const handleCreateContinue = () => {
        // Dispatch event to parent to open Create Room Modal
        const event = new CustomEvent("lobby-admin-login", { detail: "no-key-needed" });
        window.dispatchEvent(event);
    };

    return (
        <div className="space-y-6 w-full">
            {/* Game Selection - NEW */}
            <div className="grid grid-cols-2 gap-4">
                <Card
                    className="bg-gradient-to-br from-yellow-400 to-orange-500 border-none shadow-xl cursor-pointer hover:scale-105 transition-all"
                    onClick={() => { }} // Already on Lô Tô lobby
                >
                    <CardContent className="p-6 text-center">
                        <div className="text-4xl mb-2">🎱</div>
                        <h3 className="text-xl font-black text-white">Lô Tô</h3>
                        <p className="text-white/80 text-sm mt-1">Đang ở đây</p>
                    </CardContent>
                </Card>

                <Card
                    className="bg-gradient-to-br from-red-500 to-pink-600 border-none shadow-xl cursor-pointer hover:scale-105 transition-all"
                    onClick={() => nav("/baucua")}
                >
                    <CardContent className="p-6 text-center">
                        <div className="text-4xl mb-2">🎲</div>
                        <h3 className="text-xl font-black text-white">Bầu Cua</h3>
                        <p className="text-white/80 text-sm mt-1">Chơi ngay →</p>
                    </CardContent>
                </Card>
            </div>

            {/* Original cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full items-stretch">
                {/* Card A: Join Room */}
                <Card className="flex flex-col h-full bg-white/90 border-white shadow-xl shadow-blue-900/5 hover:shadow-2xl transition-all duration-300 group cursor-pointer hover:-translate-y-1">
                    <CardHeader className="pb-2">
                        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform shadow-sm">
                            🎫
                        </div>
                        <CardTitle className="text-xl font-bold text-neutral-900">Tham gia phòng Lô Tô</CardTitle>
                        <CardDescription className="text-base text-neutral-500 font-medium">Nhập mã phòng từ người tổ chức</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col justify-center py-6">
                        <Input
                            placeholder="MÃ PHÒNG (VD: A1B2)"
                            className="text-center text-xl font-black uppercase tracking-[0.2em] h-14 border-neutral-200 bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-blue-200 transition-all placeholder:font-bold placeholder:text-neutral-300 placeholder:tracking-normal"
                            maxLength={6}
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
                <Card className="flex flex-col h-full bg-white/90 border-white shadow-xl shadow-red-900/5 hover:shadow-2xl transition-all duration-300 group cursor-pointer hover:-translate-y-1">
                    <CardHeader className="pb-2">
                        <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform shadow-sm">
                            👑
                        </div>
                        <CardTitle className="text-xl font-bold text-neutral-900">Tạo phòng Lô Tô</CardTitle>
                        <CardDescription className="text-base text-neutral-500 font-medium">Tổ chức trò chơi cho bạn bè</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col justify-center px-6 py-6">
                        <p className="text-center text-neutral-400 font-medium text-base leading-relaxed">
                            Tự tạo phòng chơi, tùy chỉnh luật lệ và làm Host cho mọi người!
                        </p>
                    </CardContent>
                    <CardFooter className="pt-0">
                        <Button
                            className="w-full h-12 text-base font-bold bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/20 active:scale-95 transition-all"
                            onClick={handleCreateContinue}
                        >
                            Tạo phòng ngay
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
