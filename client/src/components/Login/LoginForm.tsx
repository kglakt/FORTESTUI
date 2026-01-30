import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { login } from "../../lib/api";
import { writeAuth } from "../../lib/auth";
import toast from "react-hot-toast";

export function LoginForm() {
    const nav = useNavigate();
    const [searchParams] = useSearchParams();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);

    const handleLogin = async () => {
        if (!username || !password) return;
        setLoading(true);
        try {
            const r = await login({ username: username.trim(), password });
            writeAuth({ user: r.user, accessToken: r.accessToken, refreshToken: r.refreshToken });
            toast.success(`Chào mừng ${r.user.displayName || r.user.username}!`);

            const params = searchParams.toString();
            nav(params ? `/?${params}` : "/");
        } catch (e: any) {
            console.error(e);
            toast.error(e?.error ?? "Đăng nhập thất bại");
        } finally {
            setLoading(false);
        }
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleLogin();
        }
    };

    return (
        <Card className="w-full max-w-[420px] bg-white/90 border border-white/60 shadow-xl shadow-neutral-200/40 backdrop-blur-xl rounded-[2rem] overflow-hidden">
            <CardHeader className="space-y-1 pb-4 text-center">
                <CardTitle className="text-2xl font-black text-neutral-900 tracking-tight">
                    Đăng nhập
                </CardTitle>
                <div className="flex flex-col items-center gap-1">
                    <CardDescription className="text-base font-medium">
                        Nhập thông tin tài khoản của bạn
                    </CardDescription>
                    <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-bold border border-blue-100">
                        Bạn đang đăng nhập vào DMS Lô Tô
                    </span>
                </div>
            </CardHeader>

            <CardContent className="grid gap-5">
                {/* Switcher (Keeping legacy look but simplified) */}
                <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100/80 rounded-full border border-neutral-100">
                    <Button variant="white" size="sm" className="bg-white shadow-sm rounded-full text-neutral-900 font-bold pointer-events-none">Đăng nhập</Button>
                    <Button variant="ghost" size="sm" className="rounded-full text-neutral-500 hover:text-neutral-900 hover:bg-white/50" onClick={() => nav(searchParams.toString() ? `/register?${searchParams.toString()}` : "/register")}>Tạo tài khoản</Button>
                </div>

                <div className="flex flex-col gap-4">
                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-neutral-700 ml-1">Tên đăng nhập</label>
                        <Input
                            placeholder="Nhập username..."
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            onKeyDown={onKeyDown}
                            disabled={loading}
                            className="h-11 rounded-xl bg-white border-neutral-200 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all font-medium"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-neutral-700 ml-1">Mật khẩu</label>
                        <div className="relative">
                            <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                onKeyDown={onKeyDown}
                                disabled={loading}
                                className="h-11 rounded-xl bg-white border-neutral-200 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all font-medium pr-10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 transition-colors p-1"
                            >
                                {showPassword ? "👁️" : "🙈"}
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center space-x-2 ml-1">
                        <input
                            type="checkbox"
                            id="remember"
                            checked={rememberMe}
                            onChange={e => setRememberMe(e.target.checked)}
                            className="h-4 w-4 rounded border-neutral-300 text-red-600 focus:ring-red-500"
                        />
                        <label
                            htmlFor="remember"
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-neutral-600 user-select-none cursor-pointer"
                        >
                            Ghi nhớ đăng nhập
                        </label>
                    </div>
                </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-4 pt-2">
                <Button
                    size="lg"
                    className={`w-full rounded-full text-lg h-12 font-bold shadow-lg shadow-red-500/20 active:scale-[0.98] transition-all
                        ${username && password ? "bg-red-600 hover:bg-red-700 text-white" : "bg-neutral-200 text-neutral-400 hover:bg-neutral-300"}`}
                    onClick={handleLogin}
                    disabled={loading || !username || !password}
                >
                    {loading ? (
                        <span className="flex items-center gap-2">
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Đang xử lý...
                        </span>
                    ) : "Đăng nhập ngay"}
                </Button>

                <div className="text-xs text-center text-neutral-400 font-medium">
                    Quên mật khẩu? Vui lòng liên hệ Admin để cấp lại.
                </div>
            </CardFooter>
        </Card>
    );
}
