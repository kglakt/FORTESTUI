import React, { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

export const PRESETS = [
    { name: "Neutral Gray", value: "bg-gradient-to-br from-neutral-50/50 to-neutral-200/50" },
    { name: "Soft Blue", value: "bg-gradient-to-br from-slate-50/50 to-blue-100/50" },
    { name: "Warm Amber", value: "bg-gradient-to-br from-orange-50/50 to-amber-100/50" },
    { name: "Refreshing Mint", value: "bg-gradient-to-br from-emerald-50/50 to-teal-100/50" },
    { name: "Elegant Purple", value: "bg-gradient-to-br from-purple-50/50 to-indigo-100/50" },
    { name: "Rose Pink", value: "bg-gradient-to-br from-rose-50/50 to-pink-100/50" },
];

interface BackgroundContextType {
    preset: string; // Tailwind class string
    setPreset: (presetValue: string) => void;
}

const BackgroundContext = createContext<BackgroundContextType>({
    preset: PRESETS[0]?.value || "",
    setPreset: () => { }
});

export const useLobbyBackground = () => useContext(BackgroundContext);

export function LobbyBackgroundProvider({ children }: { children: React.ReactNode }) {
    const [preset, setPreset] = useState(PRESETS[0]?.value || "");
    const loc = useLocation();

    useEffect(() => {
        const saved = localStorage.getItem("dms_lobby_bg");
        if (saved) {
            // Validate if saved is in presets, otherwise default
            const found = PRESETS.find(p => p.value === saved);
            if (found) setPreset(found.value);
        }
    }, []);

    const updatePreset = (val: string) => {
        setPreset(val);
        localStorage.setItem("dms_lobby_bg", val);
    };

    // If not in lobby/auth (e.g. game), we might want to disable or handle differently.
    // For now, this provider just gives the class to the layout.

    return (
        <BackgroundContext.Provider value={{ preset, setPreset: updatePreset }}>
            {children}
        </BackgroundContext.Provider>
    );
}
