import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Badge } from '../Badge';
import { getSocket } from '../../lib/socket';
import { RoomSummary } from './types';
import { Search, Users, Play, LogIn, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function RoomList({ onJoin }: { onJoin: (code: string) => void }) {
    const [rooms, setRooms] = useState<RoomSummary[]>([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let socket: any;
        const init = async () => {
            try {
                socket = await getSocket();
                setLoading(false);

                // EVENT MISSING: Proposal 'rooms_list_update'
                // Listen for room updates
                socket.on("rooms_list_update", (data: RoomSummary[]) => {
                    setRooms(data);
                });
            } catch (e) {
                console.warn("Socket init failed in RoomList");
            }
        };
        init();

        return () => {
            socket?.off("rooms_list_update");
        };
    }, []);

    const filteredRooms = rooms.filter(r =>
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.code.toLowerCase().includes(search.toLowerCase())
    );

    const getStatusColor = (status: RoomSummary['status']) => {
        switch (status) {
            case 'WAITING': return 'success';
            case 'SELECTING': return 'warning';
            case 'PLAYING': return 'error';
            default: return 'default';
        }
    };

    const getStatusText = (status: RoomSummary['status']) => {
        switch (status) {
            case 'WAITING': return 'Đang chờ';
            case 'SELECTING': return 'Chọn vé';
            case 'PLAYING': return 'Đang chơi';
            case 'ENDED': return 'Kết thúc';
            default: return status;
        }
    };

    return (
        <Card className="h-full flex flex-col shadow-sm border-white/20 bg-white/40 backdrop-blur-md">
            <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                    <CardTitle className="text-lg text-primary-700 flex items-center gap-2">
                        <Users className="w-5 h-5" />
                        Phòng đang mở
                    </CardTitle>
                    <div className="relative w-48">
                        <Search className="w-4 h-4 absolute left-2 top-2.5 text-muted-foreground" />
                        <Input
                            placeholder="Tìm phòng..."
                            className="pl-8 h-9 bg-white/50"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
                <div className="h-full overflow-y-auto custom-scrollbar">
                    {rooms.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8 text-center space-y-2">
                            <div className="bg-white/50 p-3 rounded-full">
                                <Users className="w-8 h-8 opacity-50" />
                            </div>
                            <p>Chưa có phòng nào.</p>
                            <p className="text-sm">Hãy tạo phòng mới hoặc chờ Admin.</p>
                            {/* Note for Engineer: Event missing */}
                            <p className="text-xs text-red-400 mt-4 opacity-70">
                                * REALTIME: Cần event server 'rooms_list_update'
                            </p>
                        </div>
                    ) : (
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground bg-black/5 sticky top-0 backdrop-blur-sm z-10">
                                <tr>
                                    <th className="px-4 py-2 font-medium">Mã</th>
                                    <th className="px-4 py-2 font-medium">Tên phòng</th>
                                    <th className="px-4 py-2 font-medium">Host</th>
                                    <th className="px-4 py-2 font-medium text-center">SL</th>
                                    <th className="px-4 py-2 font-medium">Trạng thái</th>
                                    <th className="px-4 py-2 font-medium text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-black/5">
                                {filteredRooms.map((room, idx) => (
                                    <tr 
                                        key={room.id} 
                                        className="hover:bg-white/40 transition-colors animate-up"
                                        style={{ animationDelay: `${idx * 50}ms` }}
                                    >
                                        <td className="px-4 py-3 font-mono font-bold text-primary-600">{room.code}</td>
                                        <td className="px-4 py-3 font-medium text-gray-800">{room.name}</td>
                                        <td className="px-4 py-3 text-gray-600">{room.hostName}</td>
                                        <td className="px-4 py-3 text-center text-gray-600">
                                            {room.playerCount}/{room.maxPlayers}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge variant={getStatusColor(room.status)}>
                                                {getStatusText(room.status)}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                className="h-7 text-xs bg-primary-100 hover:bg-primary-200 text-primary-700 hover:scale-105 transition-transform"
                                                onClick={() => onJoin(room.code)}
                                            >
                                                Vào <LogIn className="w-3 h-3 ml-1" />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
