import { useEffect, useState } from "react";
import { getAdminRooms, closeRoom } from "../../lib/api";
import { readAuth } from "../../lib/auth";
import { Button } from "../../components/ui/button";
import toast from "react-hot-toast";
import { format } from "date-fns";

export default function RoomManagement() {
    const [rooms, setRooms] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const token = readAuth()?.accessToken || "";

    const fetchRooms = async () => {
        setLoading(true);
        try {
            const res = await getAdminRooms(token);
            setRooms(res.data || []);
        } catch {
            toast.error("Lỗi tải danh sách phòng");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRooms();
        const interval = setInterval(fetchRooms, 10000); // Auto refresh every 10s
        return () => clearInterval(interval);
    }, []);

    const handleClose = async (code: string) => {
        if (!confirm(`CẢNH BÁO: Bạn có chắc muốn cưỡng chế đóng phòng ${code}? Mọi tiến trình chơi sẽ bị dừng lại.`)) return;
        try {
            await closeRoom(token, code);
            toast.success("Đã đóng phòng thành công");
            fetchRooms();
        } catch {
            toast.error("Lỗi đóng phòng");
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold">Quản lý Phòng chơi</h2>
                    <p className="text-gray-500 text-sm mt-1">Danh sách các phòng đang hoạt động (Waiting & In Game)</p>
                </div>
                <Button onClick={fetchRooms} variant="outline" size="sm" disabled={loading}>
                    {loading ? "Đang tải..." : "Làm mới"}
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rooms.map(room => (
                    <div key={room.id} className="bg-white rounded-xl shadow border border-gray-100 flex flex-col overflow-hidden hover:shadow-md transition-shadow">
                        <div className="p-5 flex-1">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="font-bold text-gray-900 line-clamp-1" title={room.name}>{room.name}</h3>
                                    <div className="text-xs font-mono text-gray-500 mt-1 bg-gray-100 inline-block px-2 py-0.5 rounded">
                                        #{room.code}
                                    </div>
                                </div>
                                <span className={`px-2 py-1 rounded text-xs font-bold shrink-0 ${room.status === 'IN_GAME' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                    {room.status}
                                </span>
                            </div>

                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between py-2 border-b border-gray-50">
                                    <span className="text-gray-500">Người tạo:</span>
                                    <span className="font-medium text-blue-600">@{room.host}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-gray-50">
                                    <span className="text-gray-500">Tham gia:</span>
                                    <span className="font-medium">{room.playerCount} / {room.playerLimit}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-gray-50">
                                    <span className="text-gray-500">Tạo lúc:</span>
                                    <span className="font-medium text-gray-700">{format(new Date(room.createdAt), "HH:mm dd/MM")}</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-50 border-t border-gray-100">
                            <Button
                                variant="destructive"
                                className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200"
                                onClick={() => handleClose(room.code)}
                            >
                                🛑 Đóng phòng ngay
                            </Button>
                        </div>
                    </div>
                ))}
            </div>

            {rooms.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-dashed border-gray-300">
                    <div className="text-4xl mb-4">🏠</div>
                    <p className="font-medium text-gray-900">Không có phòng nào đang hoạt động</p>
                    <p className="text-sm text-gray-500">Hệ thống đang yên tĩnh...</p>
                </div>
            )}
        </div>
    );
}
