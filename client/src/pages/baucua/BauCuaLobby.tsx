// client/src/pages/baucua/BauCuaLobby.tsx
// Sảnh chờ Bầu Cua - tạo phòng hoặc join

import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { readAuth } from "../../lib/auth";
import { useBauCuaSocket } from "../../components/BauCua";
import { TopBar } from "../../components/TopBar";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";

export default function BauCuaLobby() {
    const nav = useNavigate();
    const [searchParams] = useSearchParams();
    const auth = readAuth();

    const [joinCode, setJoinCode] = useState("");
    const [roomName, setRoomName] = useState("Bầu Cua Vui Vẻ");
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const {
        socket,
        isConnected,
        roomState,
        error,
        createRoom,
        joinRoom,
    } = useBauCuaSocket();

    // Check auth
    useEffect(() => {
        if (!auth) {
            nav("/login");
        }
    }, [auth, nav]);

    // Auto-join from URL
    useEffect(() => {
        const roomCode = searchParams.get("room");
        if (roomCode && socket) {
            setJoinCode(roomCode);
            handleJoin(roomCode);
        }
    }, [searchParams, socket]);

    // Navigate when room state is received
    useEffect(() => {
        if (roomState) {
            toast.success(`Đã vào phòng ${roomState.room.code}!`);
            nav(`/baucua/room?room=${roomState.room.code}`);
        }
    }, [roomState, nav]);

    // Handle errors
    useEffect(() => {
        if (error) {
            toast.error(error);
            setIsLoading(false);
        }
    }, [error]);

    const handleJoin = (code?: string) => {
        const targetCode = code || joinCode;
        if (!targetCode.trim()) {
            toast.error("Vui lòng nhập mã phòng");
            return;
        }
        setIsLoading(true);
        joinRoom(targetCode.toUpperCase());
    };

    const handleCreate = () => {
        if (!roomName.trim()) {
            toast.error("Vui lòng nhập tên phòng");
            return;
        }
        setIsLoading(true);
        createRoom(roomName);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-red-900 via-red-800 to-orange-900">
            <TopBar />

            <main className="max-w-4xl mx-auto px-4 py-12">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-12"
                >
                    <h1 className="text-5xl font-black text-white mb-4 drop-shadow-lg">
                        🎲 Bầu Cua 🎲
                    </h1>
                    <p className="text-white/70 text-lg">
                        Trò chơi dân gian Việt Nam - Xóc đĩa may mắn!
                    </p>

                    {/* Back to main lobby */}
                    <button
                        onClick={() => nav("/")}
                        className="mt-4 text-white/60 hover:text-white text-sm underline"
                    >
                        ← Quay về sảnh chính
                    </button>
                </motion.div>

                {/* Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Join Room Card */}
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <Card className="bg-white/95 border-none shadow-2xl h-full">
                            <CardHeader>
                                <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center text-3xl mb-4">
                                    🎫
                                </div>
                                <CardTitle className="text-2xl">Tham gia phòng</CardTitle>
                                <CardDescription className="text-base">
                                    Nhập mã phòng từ bạn bè để tham gia
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <Input
                                    placeholder="Nhập mã phòng (VD: ABC123)"
                                    value={joinCode}
                                    onChange={e => setJoinCode(e.target.value.toUpperCase())}
                                    onKeyDown={e => e.key === "Enter" && handleJoin()}
                                    maxLength={10}
                                    className="text-center text-xl font-mono font-bold uppercase tracking-widest h-14"
                                />
                                <Button
                                    onClick={() => handleJoin()}
                                    disabled={!joinCode.trim() || isLoading || !isConnected}
                                    className="w-full h-12 text-lg font-bold bg-blue-600 hover:bg-blue-700"
                                >
                                    {isLoading ? "Đang vào..." : "Vào phòng"}
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Create Room Card */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                    >
                        <Card className="bg-white/95 border-none shadow-2xl h-full">
                            <CardHeader>
                                <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center text-3xl mb-4">
                                    👑
                                </div>
                                <CardTitle className="text-2xl">Tạo phòng mới</CardTitle>
                                <CardDescription className="text-base">
                                    Tạo phòng và mời bạn bè cùng chơi
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {!showCreateForm ? (
                                    <Button
                                        onClick={() => setShowCreateForm(true)}
                                        className="w-full h-14 text-lg font-bold bg-red-600 hover:bg-red-700"
                                    >
                                        Tạo phòng ngay
                                    </Button>
                                ) : (
                                    <>
                                        <div className="space-y-2">
                                            <label className="text-sm font-semibold text-gray-700">
                                                Tên phòng
                                            </label>
                                            <Input
                                                placeholder="Nhập tên phòng"
                                                value={roomName}
                                                onChange={e => setRoomName(e.target.value)}
                                                maxLength={50}
                                                className="h-12"
                                            />
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                onClick={() => setShowCreateForm(false)}
                                                className="flex-1"
                                            >
                                                Hủy
                                            </Button>
                                            <Button
                                                onClick={handleCreate}
                                                disabled={!roomName.trim() || isLoading || !isConnected}
                                                className="flex-1 bg-red-600 hover:bg-red-700"
                                            >
                                                {isLoading ? "Đang tạo..." : "Xác nhận"}
                                            </Button>
                                        </div>
                                    </>
                                )}

                                <p className="text-center text-gray-400 text-sm">
                                    Bạn sẽ là chủ phòng (Host) và điều khiển trò chơi
                                </p>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>

                {/* Rules */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="mt-12 bg-white/10 backdrop-blur-md rounded-2xl p-6"
                >
                    <h2 className="text-xl font-bold text-white mb-4">📜 Luật chơi</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-white/80">
                        <div className="space-y-2">
                            <h3 className="font-semibold text-yellow-400">Cách chơi:</h3>
                            <ul className="list-disc list-inside space-y-1 text-sm">
                                <li>Đặt cược vào 1 hoặc nhiều ô: Bầu, Cua, Tôm, Cá, Gà, Nai</li>
                                <li>Chủ phòng xóc 3 xúc xắc trong bát</li>
                                <li>Mở bát và xem kết quả</li>
                            </ul>
                        </div>
                        <div className="space-y-2">
                            <h3 className="font-semibold text-yellow-400">Tính thắng thua:</h3>
                            <ul className="list-disc list-inside space-y-1 text-sm">
                                <li>Mặt xuất hiện 1 lần: thắng x1</li>
                                <li>Mặt xuất hiện 2 lần: thắng x2</li>
                                <li>Mặt xuất hiện 3 lần: thắng x3</li>
                                <li>Mặt không xuất hiện: mất cược</li>
                            </ul>
                        </div>
                    </div>
                </motion.div>

                {/* Connection status */}
                {!isConnected && (
                    <div className="fixed bottom-4 left-4 bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-lg">
                        ⚠️ Đang kết nối...
                    </div>
                )}
            </main>
        </div>
    );
}
