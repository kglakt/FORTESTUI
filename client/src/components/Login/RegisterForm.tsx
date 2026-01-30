import React, { useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { register, uploadImage } from "../../lib/api";
import { writeAuth } from "../../lib/auth";
import toast from "react-hot-toast";
import { ImageCropper } from "../ImageCropper";

const AVATARS = ["😀", "😎", "🥳", "😍", "🤝", "🔥", "⭐", "💖"];

export function RegisterForm() {
    const nav = useNavigate();
    const [searchParams] = useSearchParams();
    const [username, setUsername] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [password, setPassword] = useState("");
    const [avatar, setAvatar] = useState<string>("😀");

    // For Cropping logic
    const [tempImgSrc, setTempImgSrc] = useState<string | null>(null);
    const [isCropping, setIsCropping] = useState(false);

    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast.error("Vui lòng chọn file hình ảnh (image/*)");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("File quá lớn (max 5MB)");
            return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
            const result = ev.target?.result as string;
            setTempImgSrc(result);
            setIsCropping(true);
            if (fileInputRef.current) fileInputRef.current.value = "";
        };
        reader.readAsDataURL(file);
    };

    const onCropComplete = (croppedBase64: string) => {
        setAvatar(croppedBase64);
        setIsCropping(false);
        setTempImgSrc(null);
    };

    const handleRegister = async () => {
        if (!username || !password) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }

        const hasUpperCase = /[A-Z]/.test(password);
        const hasNumber = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

        if (!hasUpperCase || !hasNumber || !hasSpecialChar) {
            toast.error("Mật khẩu phải chứa ít nhất 1 chữ hoa, 1 số và 1 ký tự đặc biệt");
            return;
        }

        setIsLoading(true);
        try {
            let finalAvatar = avatar;

            // If avatar is base64 (uploaded image), upload it first
            if (avatar.startsWith("data:image")) {
                const uploadRes = await uploadImage(avatar);
                // Use relative URL to avoid mixed content (HTTP vs HTTPS) issues
                // Nginx or the server proxy must handle /uploads/ route
                finalAvatar = uploadRes.url;
            }

            const r = await register({
                username: username.trim(),
                password,
                displayName: displayName.trim() || undefined,
                avatar: finalAvatar
            });
            writeAuth({ user: r.user, accessToken: r.accessToken, refreshToken: r.refreshToken });
            toast.success(`Chào mừng thành viên mới: ${r.user.displayName || r.user.username}!`);

            const params = searchParams.toString();
            nav(params ? `/?${params}` : "/");
        } catch (e: any) {
            toast.error(e?.error ?? "Đăng ký thất bại");
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleRegister();
        }
    };

    return (
        <>
            {/* Image Cropper Modal (Portal-like behavior if simply rendered here) */}
            {isCropping && tempImgSrc && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        <ImageCropper
                            imageSrc={tempImgSrc}
                            onCancel={() => { setIsCropping(false); setTempImgSrc(null); }}
                            onCrop={onCropComplete}
                            onFileChange={handleFileChange}
                        />
                    </div>
                </div>
            )}

            <Card className="w-full max-w-[420px] bg-white/90 border border-white/60 shadow-xl shadow-neutral-200/40 backdrop-blur-xl rounded-[2rem] overflow-hidden">
                <CardHeader className="space-y-1 pb-4 text-center">
                    <CardTitle className="text-2xl font-black text-neutral-900 tracking-tight">
                        Tạo tài khoản
                    </CardTitle>
                    <div className="flex flex-col items-center gap-1">
                        <CardDescription className="text-base font-medium">
                            Tham gia cộng đồng DMS Lô Tô ngay hôm nay
                        </CardDescription>
                    </div>
                </CardHeader>

                <CardContent className="grid gap-5">
                    {/* Switcher */}
                    <div className="grid grid-cols-2 gap-1 p-1 bg-neutral-100/80 rounded-full border border-neutral-100">
                        <Button variant="ghost" size="sm" className="rounded-full text-neutral-500 hover:text-neutral-900 hover:bg-white/50" onClick={() => nav(searchParams.toString() ? `/login?${searchParams.toString()}` : "/login")}>Đăng nhập</Button>
                        <Button variant="white" size="sm" className="bg-white shadow-sm rounded-full text-neutral-900 font-bold pointer-events-none">Đăng ký</Button>
                    </div>

                    {/* Avatar Selection */}
                    <div className="flex flex-col items-center gap-3 py-2">
                        <div className="relative group">
                            <div
                                className="h-24 w-24 rounded-full border-4 border-white shadow-lg bg-gradient-to-br from-neutral-100 to-white flex items-center justify-center text-5xl overflow-hidden relative"
                            >
                                {avatar.startsWith("data:") || avatar.startsWith("http") || avatar.startsWith("/") ? (
                                    <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <span>{avatar}</span>
                                )}
                            </div>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                        />

                        <Button
                            type="button"
                            size="sm"
                            className="rounded-full gap-2 text-xs font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 shadow-sm border border-blue-100 px-4 h-8 transition-all"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
                            Tải ảnh đại diện
                        </Button>

                        <div className="text-center space-y-2 mt-1">
                            <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wide">Hoặc chọn Sticker</p>
                            <div className="flex gap-2 justify-center flex-wrap max-w-[280px]">
                                {AVATARS.map(emoji => (
                                    <button
                                        key={emoji}
                                        onClick={() => setAvatar(emoji)}
                                        className={`h-9 w-9 rounded-full flex items-center justify-center text-xl transition-all hover:scale-110 active:scale-95 ${avatar === emoji ? "bg-white ring-2 ring-red-500 shadow-md scale-110" : "bg-neutral-50 hover:bg-neutral-200"}`}
                                    >
                                        {emoji}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <label className="text-sm font-bold text-neutral-700 ml-1">Tên đăng nhập *</label>
                            <Input
                                placeholder="user123..."
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                onKeyDown={onKeyDown}
                                disabled={isLoading}
                                className="h-11 rounded-xl bg-white border-neutral-200 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all font-medium"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-bold text-neutral-700 ml-1">Mật khẩu *</label>
                            <Input
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                onKeyDown={onKeyDown}
                                disabled={isLoading}
                                className="h-11 rounded-xl bg-white border-neutral-200 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all font-medium"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-bold text-neutral-700 ml-1">Tên hiển thị (Tùy chọn)</label>
                            <Input
                                placeholder="VD: Anh Ba Hưng"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                onKeyDown={onKeyDown}
                                disabled={isLoading}
                                className="h-11 rounded-xl bg-white border-neutral-200 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all font-medium"
                            />
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="pt-2 pb-6">
                    <Button
                        size="lg"
                        className={`w-full rounded-full text-lg h-12 font-bold shadow-lg shadow-red-500/20 active:scale-[0.98] transition-all
                            ${username && password ? "bg-red-600 hover:bg-red-700 text-white" : "bg-neutral-200 text-neutral-400 hover:bg-neutral-300"}`}
                        onClick={handleRegister}
                        disabled={isLoading || !username || !password}
                    >
                        {isLoading ? "Đang xử lý..." : "Hoàn tất đăng ký"}
                    </Button>
                </CardFooter>
            </Card>
        </>
    );
}
