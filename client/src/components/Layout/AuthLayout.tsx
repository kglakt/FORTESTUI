import React from 'react';
import { Card } from "../ui/card";
import { useBackground } from '../Background';

export function AuthLayout({ children, rightContent }: { children?: React.ReactNode, rightContent: React.ReactNode }) {
    const { mode } = useBackground();

    return (
        <div className="flex min-h-[calc(100vh-80px)] w-full">
            {/* Left Column: Brand / Info (Desktop Only) */}
            <div className="hidden lg:flex w-1/2 flex-col justify-center items-start p-12 lg:p-20 relative">
                {/* Overlay only for this section if needed, but we rely on global background.
                    Prompt says: "Auth Split Layout - desktop grid 2 cols"
                    "Left: Brand/Logo/tagline/blurred background"
                 */}
                <div className={`absolute inset-0 rounded-3xl m-8 ${mode === 'slideshow' ? 'bg-white/40 backdrop-blur-md' : 'bg-transparent'}`}></div>

                <div className="relative z-10 space-y-6">
                    <img src="/header-logo.png" alt="Kido" className="h-16 w-auto" />
                    <h1 className="text-4xl font-black text-kido-red-600 uppercase tracking-tight">DMS LÔ TÔ</h1>
                    <p className="text-xl font-medium text-neutral-800 max-w-md">
                        Gắn kết yêu thương - Vui cùng KIDO Group.
                        Hãy tham gia để nhận những phần quà hấp dẫn!
                    </p>
                </div>
            </div>

            {/* Right Column: Auth Card */}
            <div className="flex-1 flex flex-col items-center justify-center p-4">
                <div className="w-full max-w-[480px]">
                    {rightContent}
                </div>
            </div>
        </div>
    );
}
