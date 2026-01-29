import React, { createContext, useContext, useEffect, useState } from "react";

// 1. Filtered Wallpapers (Only local "personal" files)
const WALLPAPERS = [
    // Local Team Photos
    "/backgrounds/z7476482545345_7b677889eaaaf63ef801832ceabbea84.jpg",
    "/backgrounds/z7476482593411_203c315ae341b9129b17672056019040.jpg",
    "/backgrounds/z7476482712684_6114c220f93b2e905cf19eed34ba8023.jpg",
    "/backgrounds/z7476482913213_3161acf46c64e792fcd37a48c74ce87f.jpg",
    "/backgrounds/z7476482976833_0eab6c5c01786a75e4b088b023271c90.jpg",
    "/backgrounds/z7476482982974_9fa4a866451f5dc7c64ff31957731e2e.jpg",
    "/backgrounds/z7476483013460_e402fc8f805cb6cba07a95ffcea15e25.jpg",
    "/backgrounds/z7476483157793_3cdb5643ae833201d505c7a5bc6767ef.jpg",
    "/backgrounds/z7476483221717_1d906692f4207e314fa9f85e710a41aa.jpg",
    "/backgrounds/z7476483228841_cb25f4772afb24cb17c3229ae4101618.jpg",
    "/backgrounds/z7476483350840_0632adb54a189655523e74e415110a9d.jpg",
    "/backgrounds/z7476483410852_b82f896eb73bba0142f34f44033e93fb.jpg",
    "/backgrounds/z7476483473294_537891e003274c2957ce6907bec60a10.jpg",
    "/backgrounds/z7476483517739_d74b805fab088e2ac168972e116c91ed.jpg",
    "/backgrounds/z7476483675650_661f590546744fd75e51331fd887bf94.jpg",
    "/backgrounds/z7476483697714_fa4bb686022f8822fcf09ef99ebbaa6d.jpg",
    "/backgrounds/z7476483824990_7e5c3254f858020045d217b9f13c33e9.jpg",
    "/backgrounds/z7476545349621_2cdeb418c442f6b214a241167bf0a38f.jpg",
    "/backgrounds/z7476552058360_7f66228d815883d0273e59e855f37ee5.jpg",
    "/backgrounds/z7476552073526_ed489bc549c904e422e7e1c3eecc2d82.jpg",
    "/backgrounds/z7476552079594_eeb080fd72a4b6b000b9e07b83ed48b0.jpg",
    "/backgrounds/z7476552090275_4c7282bf7ba35e58d4c4a5b62b458ce9.jpg",
    "/backgrounds/z7476552093628_eaddeee98d3234f31db44d592e6f7a1e.jpg"
];

const SOLID_COLORS = [
    "bg-neutral-100", // Basic White
    "bg-blue-50",
    "bg-emerald-50",
    "bg-rose-50",
    "bg-amber-50",
    "bg-violet-50",
    "bg-sky-50",
    "bg-stone-100"
];

type BgMode = "slideshow" | "solid";

interface BackgroundContextType {
    mode: BgMode;
    toggleMode: () => void;
    solidColorIndex: number;
    cycleSolidColor: () => void;
}

const BackgroundContext = createContext<BackgroundContextType | undefined>(undefined);

export function useBackground() {
    const ctx = useContext(BackgroundContext);
    if (!ctx) throw new Error("useBackground must be used within BackgroundProvider");
    return ctx;
}

function BackgroundDisplay() {
    const { mode, solidColorIndex } = useBackground();
    const [bgIndex, setBgIndex] = useState(0);

    // Random start for slideshow
    useEffect(() => {
        setBgIndex(Math.floor(Math.random() * WALLPAPERS.length));
    }, []);

    // Slideshow interval
    useEffect(() => {
        if (mode !== "slideshow") return;

        const interval = setInterval(() => {
            setBgIndex(prev => {
                let next = Math.floor(Math.random() * WALLPAPERS.length);
                while (next === prev && WALLPAPERS.length > 1) {
                    next = Math.floor(Math.random() * WALLPAPERS.length);
                }
                return next;
            });
        }, 18000);

        return () => clearInterval(interval);
    }, [mode]);

    const solidClass = SOLID_COLORS[solidColorIndex] || SOLID_COLORS[0];

    return (
        <div className={`fixed inset-0 -z-50 overflow-hidden transition-colors duration-1000 ${mode === 'solid' ? solidClass : 'bg-neutral-900'}`}>
            {/* When in slideshow mode, the background container can be dark to avoid flashes */}

            {WALLPAPERS.map((src, idx) => (
                <div
                    key={src}
                    className={`absolute inset-0 bg-center bg-no-repeat transition-opacity duration-[2000ms] ease-in-out blur-[3px] scale-105 ${(mode === "slideshow" && idx === bgIndex) ? "opacity-100" : "opacity-0"
                        }`}
                    style={{
                        backgroundImage: `url(${src})`,
                        backgroundSize: "100% 100%"
                    }}
                />
            ))}

            {/* No overlay, so images are vivid as requested */}
        </div>
    );
}

export function BackgroundProvider({ children }: { children: React.ReactNode }) {
    // Force 'solid' mode to ensure images are removed as requested
    const [mode, setMode] = useState<BgMode>("solid");

    /* Legacy:
    const [mode, setMode] = useState<BgMode>(() => {
        return (localStorage.getItem("kido_bg_mode") as BgMode) || "solid";
    });
    */

    const [solidColorIndex, setSolidColorIndex] = useState(() => {
        const saved = localStorage.getItem("kido_bg_solid_idx");
        return saved ? parseInt(saved, 10) : 0;
    });

    const toggleMode = () => {
        const next = mode === "slideshow" ? "solid" : "slideshow";
        setMode(next);
        localStorage.setItem("kido_bg_mode", next);
    };

    const cycleSolidColor = () => {
        setSolidColorIndex(prev => {
            const next = (prev + 1) % SOLID_COLORS.length;
            localStorage.setItem("kido_bg_solid_idx", next.toString());
            return next;
        });
    };

    return (
        <BackgroundContext.Provider value={{ mode, toggleMode, solidColorIndex, cycleSolidColor }}>
            <BackgroundDisplay />
            {children}
        </BackgroundContext.Provider>
    );
}
