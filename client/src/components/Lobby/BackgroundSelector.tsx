import React from "react";
import { useLobbyBackground, PRESETS } from "./BackgroundContext";
import { Button } from "../ui/button";

export function BackgroundSelector() {
    const { preset, setPreset } = useLobbyBackground();
    const [isOpen, setIsOpen] = React.useState(false);

    return (
        <div className="relative">
            <Button
                variant="outline"
                size="sm"
                onClick={() => setIsOpen(!isOpen)}
                className="gap-2 bg-white/50 backdrop-blur border-neutral-200 hover:bg-white"
            >
                <span className="text-xs">🎨</span> Đổi nền
            </Button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 z-50 w-48 bg-white rounded-xl shadow-xl border border-neutral-100 p-2 grid gap-1 animate-in zoom-in-95 duration-200">
                        <div className="text-xs font-semibold text-neutral-400 px-2 py-1 uppercase tracking-wider">Chọn màu nền</div>
                        {PRESETS.map((p) => (
                            <button
                                key={p.value}
                                onClick={() => {
                                    setPreset(p.value);
                                    setIsOpen(false);
                                }}
                                className={`flex items-center gap-2 px-2 py-2 rounded-lg text-sm font-medium transition-all ${preset === p.value ? "bg-neutral-100 text-neutral-900" : "hover:bg-neutral-50 text-neutral-600"}`}
                            >
                                <div className={`w-4 h-4 rounded-full shadow-sm border border-white ${p.value.replace("bg-gradient-to-br", "bg-linear-to-br")}`} />
                                {p.name}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
