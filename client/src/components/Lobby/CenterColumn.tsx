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
        if (!adminKey.trim()) return;
        // ... (previous logic)
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full items-start">
            {/* Card A: Join Room */}
            <Card className="flex flex-col bg-white/90 border-white shadow-xl shadow-blue-900/5 hover:shadow-2xl transition-all duration-300 group">
                <CardHeader>
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mb-2 group-hover:scale-110 transition-transform">
                        🎫
                    </div>
                    <CardTitle className="text-xl font-bold text-neutral-800">Tham gia phòng</CardTitle>
                    <CardDescription>Nhập mã phòng từ người tổ chức</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                    <Input
                        placeholder="Mã phòng (VD: A1B2)"
                        className="text-center font-mono text-lg uppercase tracking-widest h-12 border-neutral-200 bg-neutral-50 focus:bg-white"
                        maxLength={6}
                        value={joinCode}
                        onChange={e => setJoinCode(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handleJoin()}
                        onFocus={handleFocus}
                        onBlur={handleBlur}
                    />
                </CardContent>
                <CardFooter>
                    <Button
                        className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20"
                        onClick={handleJoin}
                        disabled={!joinCode || isLoading}
                    >
                        {isLoading ? "Đang vào..." : "Vào phòng ngay"}
                    </Button>
                </CardFooter>
            </Card>

            {/* Card B: Create Room */}
            <Card className="flex flex-col bg-white/90 border-white shadow-xl shadow-red-900/5 hover:shadow-2xl transition-all duration-300 group">
                <CardHeader>
                    <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-2xl mb-2 group-hover:scale-110 transition-transform">
                        👑
                    </div>
                    <CardTitle className="text-xl font-bold text-neutral-800">Tạo phòng mới</CardTitle>
                    <CardDescription>Dành cho Admin tổ chức trò chơi</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                    <Input
                        type="password"
                        placeholder="Nhập Admin Key để mở"
                        className="text-center text-lg h-12 border-neutral-200 bg-neutral-50 focus:bg-white"
                        value={adminKey}
                        onChange={e => setAdminKey(e.target.value)}
                        // Parent will handle this
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && adminKey) {
                                // Emit or call parent
                                const event = new CustomEvent("lobby-admin-login", { detail: adminKey });
                                window.dispatchEvent(event);
                            }
                        }}
                    />
                </CardContent>
                <CardFooter>
                    <Button
                        variant="outline"
                        className="w-full h-11 border-neutral-200 hover:bg-neutral-50 hover:text-neutral-900"
                        disabled={!adminKey}
                        onClick={() => {
                            const event = new CustomEvent("lobby-admin-login", { detail: adminKey });
                            window.dispatchEvent(event);
                        }}
                    >
                        Tiếp tục →
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
