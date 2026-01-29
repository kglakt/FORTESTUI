// Modern Lobby Implementation
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { readAuth, setRoomCode } from "../lib/auth";
import { getSocket } from "../lib/socket";

import { LobbyLayout } from "../components/Lobby/LobbyLayout";
import { LeftColumn } from "../components/Lobby/LeftColumn";
import { CenterColumn } from "../components/Lobby/CenterColumn";
import { RightColumn } from "../components/Lobby/RightColumn";
import { BelowFold } from "../components/Lobby/BelowFold";

import { Button } from "../components/ui/button"; // Keeping for legacy reference if needed, though strictly sub-components use it directly.
import { Input } from "../components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "../components/ui/card";

export default function Lobby() {
    const nav = useNavigate();
    const auth = readAuth();

    // Legacy Admin Create Room State (Kept for compatibility with Center Column logic)
    const [isAdminMode, setIsAdminMode] = useState(false);
    const [adminKey, setAdminKey] = useState("");
    const [roomName, setRoomName] = useState("KIDO - Gắn kết yêu thương");
    const [ticketCount, setTicketCount] = useState(60);
    const [playerLimit, setPlayerLimit] = useState(20);
    const [winRule, setWinRule] = useState<"ONE_LINE" | "TWO_LINES" | "FULL_HOUSE">("ONE_LINE");
    const [allowMultiWinner, setAllowMultiWinner] = useState(false);

    // Socket State
    const [socket, setSocket] = useState<any>(null);

    useEffect(() => {
        if (!auth) {
            nav("/login");
            return;
        }

        let cleanup: (() => void) | undefined;
        (async () => {
            try {
                const s = await getSocket();
                setSocket(s);

                // Legacy listeners to handle "room_state" for navigation or errors
                const onRoomState = (st: any) => {
                    if (st.room?.code) {
                        setRoomCode(st.room.code);
                        nav(st.room.status === "IN_GAME" ? "/game" : "/tickets");
                    }
                };
                const onActionError = (e: any) => toast.error(e?.message ?? "Lỗi tác vụ");

                s.on("room_state", onRoomState);
                s.on("action_error", onActionError);

                cleanup = () => {
                    s.off("room_state", onRoomState);
                    s.off("action_error", onActionError);
                };
            } catch (e) {
                console.warn("Lobby socket connection failed");
            }
        })();

        // Listen for internal events from sub-components
        const handleAdminLogin = (e: any) => {
            const key = e.detail;
            setAdminKey(key);
            setIsAdminMode(true); // Switch to create mode (Modal or conditional view)
        };
        window.addEventListener("lobby-admin-login", handleAdminLogin);

        return () => {
            if (cleanup) cleanup();
            window.removeEventListener("lobby-admin-login", handleAdminLogin);
        };
    }, []);

    const handleJoinRoom = (code: string) => {
        if (!socket) {
             // If socket is missing (failed to connect), prompt user to refresh or login
             toast.error("Mất kết nối máy chủ. Vui lòng tải lại trang hoặc đăng nhập lại.");
             // Optional: Attempt to reconnect or redirect
             setTimeout(() => {
                 const a = readAuth();
                 if (!a) nav("/login");
                 else window.location.reload();
             }, 2000);
             return;
        }

        // Save to Recent Rooms (Local Only)
        try {
            const key = 'kido_recent_rooms';
            const raw = localStorage.getItem(key);
            let list: any[] = raw ? JSON.parse(raw) : [];
            list = list.filter((r: any) => r.code !== code);
            list.unshift({ code, lastJoined: Date.now() });
            localStorage.setItem(key, JSON.stringify(list.slice(0, 10)));
        } catch (e) {
            console.error(e);
        }

        socket.emit("join_room", { roomCode: code });
    };

    const handleCreateRoom = () => {
        if (!socket) return;
        socket.emit("create_room", {
            adminKey,
            config: {
                name: roomName,
                ticketCount: Number(ticketCount),
                maxPlayers: Number(playerLimit),
                winCondition: winRule,
                allowMultipleWinners: allowMultiWinner
            }
        });
    };

    // If Admin Mode is active, we might show a Modal or replace Center Column.
    // For simplicity and "Modern Vibe", let's use a nice localized overlay or just replace CenterContent.

    // NOTE: For the strict "3 col layout" request, if user enters Admin Mode, 
    // we should probably keep the layout but change the Center Column content to the "Create Form".

    return (
        <LobbyLayout
            left={<LeftColumn />}
            center={
                !isAdminMode ? (
                    <CenterColumn socket={socket} onJoin={handleJoinRoom} />
                ) : (
                    <Card className="w-full max-w-lg mx-auto bg-white/95 border-red-100 shadow-2xl animate-in zoom-in-95">
                        <CardHeader>
                            <CardTitle className="flex justify-between items-center">
                                <span>👑 Thiết lập phòng</span>
                                <Button variant="ghost" size="sm" onClick={() => setIsAdminMode(false)}>✕</Button>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Reusing logic from old Lobby form */}
                            <div className="space-y-2">
                                <label className="text-sm font-semibold">Tên phòng</label>
                                <Input value={roomName} onChange={e => setRoomName(e.target.value)} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold">Số lượng vé</label>
                                    <Input type="number" value={ticketCount} onChange={e => setTicketCount(Number(e.target.value))} />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold">Giới hạn người</label>
                                    <Input type="number" value={playerLimit} onChange={e => setPlayerLimit(Number(e.target.value))} />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-semibold">Luật thắng</label>
                                <select
                                    className="w-full h-10 px-3 rounded-md border border-neutral-200 bg-white"
                                    value={winRule}
                                    onChange={(e: any) => setWinRule(e.target.value)}
                                >
                                    <option value="ONE_LINE">1 Dòng (Kinh điển)</option>
                                    <option value="TWO_LINES">2 Dòng (Nâng cao)</option>
                                    <option value="FULL_HOUSE">Full House (Đặc biệt)</option>
                                </select>
                            </div>
                            <div className="pt-4">
                                <Button className="w-full bg-red-600 hover:bg-red-700 text-white" onClick={handleCreateRoom}>
                                    Xác nhận tạo
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )
            }
            right={<RightColumn />}
            below={<BelowFold onJoin={handleJoinRoom} />}
        />
    );
}
