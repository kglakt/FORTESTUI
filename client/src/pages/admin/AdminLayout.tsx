import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { readAuth, clearAuth, writeAuth, type AuthUser } from "../../lib/auth";
import { setupAdmin, me } from "../../lib/api";
import { Button } from "../../components/ui/button";
import toast from "react-hot-toast";

export default function AdminLayout() {
    const nav = useNavigate();
    const [auth, setAuth] = useState(readAuth());
    const [promptKey, setPromptKey] = useState(false);
    const [key, setKey] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const check = async () => {
            const a = readAuth();
            if (!a) {
                nav("/login");
                return;
            }
            // Check fresh me
            try {
                const res = await me(a.accessToken);
                const role = res.user.role;
                if (role !== "ADMIN") {
                    setPromptKey(true);
                } else {
                    // Update role in local storage if missing
                    if (a.user.role !== "ADMIN") {
                        a.user.role = "ADMIN";
                        writeAuth(a);
                    }
                    setAuth({ ...a });
                }
            } catch {
                nav("/login");
            } finally {
                setLoading(false);
            }
        };
        check();
    }, [nav]);

    const handleSetup = async () => {
        if (!auth) return;
        try {
            await setupAdmin(auth.accessToken, key);
            toast.success("Đã nâng cấp quyền Admin! Bạn sẽ được đăng xuất để cập nhật.");
            clearAuth();
            window.location.href = "/login";
        } catch (e) {
            toast.error("Sai Key Admin hoặc lỗi hệ thống!");
        }
    };

    if (loading) return <div className="p-10 text-center">Đang tải...</div>;

    if (promptKey) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-100 p-4">
                <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg">
                    <h2 className="text-xl font-bold mb-4 text-center">Kích hoạt quyền Admin</h2>
                    <p className="text-sm text-gray-500 mb-4 text-center">Tài khoản của bạn chưa có quyền Admin. Vui lòng nhập Admin Key (trong file .env server) để kích hoạt.</p>
                    <input
                        type="password"
                        className="w-full border p-2 rounded mb-4"
                        placeholder="Nhập Admin Key..."
                        value={key}
                        onChange={e => setKey(e.target.value)}
                    />
                    <Button onClick={handleSetup} className="w-full mb-2 bg-red-600 hover:bg-red-700">Xác nhận</Button>
                    <Button variant="ghost" className="w-full" onClick={() => nav("/")}>Quay lại trang chủ</Button>
                </div>
            </div>
        );
    }

    if (!auth) return null;

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Sidebar */}
            <div className="w-64 bg-white border-r shadow-sm flex flex-col shrink-0">
                <div className="p-6 border-b">
                    <h1 className="text-2xl font-bold text-red-600">Loto Admin</h1>
                    <p className="text-sm text-gray-500 truncate">@{auth.user.username}</p>
                </div>
                <nav className="flex-1 p-4 space-y-2">
                    <NavLink to="/admin/users" className={({ isActive }) => `block px-4 py-2 rounded transition-colors ${isActive ? 'bg-red-50 text-red-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                        👥 QL Người chơi
                    </NavLink>
                    <NavLink to="/admin/rooms" className={({ isActive }) => `block px-4 py-2 rounded transition-colors ${isActive ? 'bg-red-50 text-red-600 font-medium' : 'text-gray-600 hover:bg-gray-50'}`}>
                        🎮 QL Phòng chơi
                    </NavLink>
                </nav>
                <div className="p-4 border-t">
                    <Button variant="outline" className="w-full" onClick={() => nav("/")}>
                        Về trang chủ
                    </Button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto bg-gray-50">
                <div className="p-8 max-w-6xl mx-auto">
                    <Outlet />
                </div>
            </div>
        </div>
    );
}
