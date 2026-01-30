import { useEffect, useState } from "react";
import { getAdminUsers, banUser } from "../../lib/api";
import { readAuth } from "../../lib/auth";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import toast from "react-hot-toast";
import { format } from "date-fns";

export default function UserManagement() {
    const [users, setUsers] = useState<any[]>([]);
    const [meta, setMeta] = useState<any>({});
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const token = readAuth()?.accessToken || "";

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await getAdminUsers(token, page, search);
            setUsers(res.data || []);
            setMeta(res.meta || {});
        } catch {
            toast.error("Lỗi tải danh sách người dùng");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, [page, search]); // Note: In production, debounce search

    const handleBan = async (id: string, currentStatus: boolean, username: string) => {
        if (!confirm(`Bạn có chắc chắn muốn ${currentStatus ? "MỞ KHÓA" : "KHÓA"} tài khoản ${username}?`)) return;

        setActionLoading(id);
        try {
            await banUser(token, id, !currentStatus);
            toast.success("Cập nhật thành công");
            fetchUsers();
        } catch {
            toast.error("Lỗi cập nhật");
        } finally {
            setActionLoading(null);
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Quản lý Người chơi</h2>
            </div>

            <div className="flex gap-4 mb-4">
                <Input
                    placeholder="Tìm kiếm theo username..."
                    className="max-w-xs bg-white"
                    value={search}
                    onChange={e => { setSearch(e.target.value); setPage(1); }}
                />
            </div>

            <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-100 animate-in">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50/50 border-b border-gray-100">
                            <tr>
                                <th className="p-4 font-medium text-gray-500 text-sm uppercase tracking-wider">Người chơi</th>
                                <th className="p-4 font-medium text-gray-500 text-sm uppercase tracking-wider">Vai trò</th>
                                <th className="p-4 font-medium text-gray-500 text-sm uppercase tracking-wider">Ngày tham gia</th>
                                <th className="p-4 font-medium text-gray-500 text-sm uppercase tracking-wider">Trạng thái</th>
                                <th className="p-4 font-medium text-gray-500 text-sm uppercase tracking-wider text-right">Hành động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-gray-500 animate-pulse">Đang tải dữ liệu...</td>
                                </tr>
                            ) : (!users || users.length === 0) ? (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-gray-500">Không tìm thấy người dùng nào</td>
                                </tr>
                            ) : (
                                users.map((u, idx) => (
                                    <tr key={u.id} className="hover:bg-blue-50/50 transition-all duration-200 animate-up" style={{ animationDelay: `${idx * 50}ms` }}>
                                        <td className="p-4">
                                            <div className="font-semibold text-gray-900">{u.displayName || "Chưa đặt tên"}</div>
                                            <div className="text-sm text-gray-500">@{u.username}</div>
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium shadow-sm border ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-800 border-purple-200' : 'bg-blue-100 text-blue-800 border-blue-200'}`}>
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="p-4 text-sm text-gray-600">
                                            {format(new Date(u.createdAt), "dd/MM/yyyy")}
                                        </td>
                                        <td className="p-4">
                                            {u.isBanned ? (
                                                <span className="inline-flex items-center gap-1 text-red-700 bg-red-50 px-2 py-1 rounded text-xs font-semibold border border-red-100 shadow-sm">
                                                    ⛔ Bị khóa
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-2 py-1 rounded text-xs font-semibold border border-green-100 shadow-sm">
                                                    ✅ Hoạt động
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-4 text-right">
                                            {u.role !== 'ADMIN' && (
                                                <Button
                                                    size="sm"
                                                    variant={u.isBanned ? "outline" : "destructive"}
                                                    disabled={actionLoading === u.id}
                                                    onClick={() => handleBan(u.id, u.isBanned, u.username)}
                                                    className="h-8 transition-all hover:scale-105"
                                                >
                                                    {actionLoading === u.id ? "..." : (u.isBanned ? "Mở khóa" : "Khóa")}
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-3">
                <Button
                    disabled={page <= 1 || loading}
                    onClick={() => setPage(p => p - 1)}
                    variant="outline"
                    size="sm"
                >
                    Trước
                </Button>
                <div className="text-sm font-medium text-gray-600">
                    Trang {page} / {Math.ceil((meta.total || 0) / (meta.limit || 1)) || 1}
                </div>
                <Button
                    disabled={page * meta.limit >= meta.total || loading}
                    onClick={() => setPage(p => p + 1)}
                    variant="outline"
                    size="sm"
                >
                    Sau
                </Button>
            </div>
        </div>
    );
}
