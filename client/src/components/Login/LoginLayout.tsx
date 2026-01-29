import React from "react";

export function LoginLayout({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
    return (
        <div className="flex min-h-screen w-full relative overflow-hidden text-neutral-800">
            {/* Background enhancement layers */}
            {/* Global gradient overlay for richness */}
            <div className="absolute inset-0 bg-gradient-to-tr from-neutral-50/80 via-transparent to-blue-50/30 z-0 pointer-events-none" />

            {/* Blur blobs - soft decoration at corners */}
            <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-blue-200/20 blur-[120px] rounded-full z-0 pointer-events-none mix-blend-multiply" />
            <div className="absolute -bottom-[20%] -right-[10%] w-[50%] h-[50%] bg-red-200/20 blur-[120px] rounded-full z-0 pointer-events-none mix-blend-multiply" />

            <div className="relative z-10 w-full max-w-[1920px] mx-auto flex flex-col lg:flex-row h-full min-h-screen">
                {/* Left Column (Info) */}
                <div className="w-full lg:w-[50%] xl:w-[45%] flex flex-col justify-center p-6 lg:p-12 xl:p-20 relative order-2 lg:order-1 lg:h-screen lg:sticky lg:top-0">
                    {left}
                </div>

                {/* Right Column (Form) */}
                <div className="w-full lg:w-[50%] xl:w-[55%] flex flex-col items-center justify-center p-4 lg:p-8 order-1 lg:order-2">
                    {right}
                </div>
            </div>
        </div>
    );
}
