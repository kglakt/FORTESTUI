// client/src/components/BauCua/BowlAndDice.tsx
// Premium 3D PNG-Based Bowl & Dish Stage
// Requires PNG assets in /public/baucua/

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { BauCuaFace, FACE_EMOJI, BauCuaPhase } from "./types";

// =========================================================
// CONFIGURATION
// =========================================================

// Set to true when PNG assets are ready in /public/baucua/
const USE_PNG_ASSETS = true;

// Asset paths (relative to /public/)
const ASSETS = {
    stageShadow: "/baucua/stage_shadow.png",
    dish: "/baucua/dish.png",
    contactShadow: "/baucua/contact_shadow.png",
    lidShadow: "/baucua/lid_shadow.png",
    lid: "/baucua/lid.png",
};

// Stage dimensions (matches PNG canvas aspect ratio)
const STAGE = {
    width: 400,      // Display width in px
    aspectRatio: 4 / 3, // width/height = 1024/768
};

// =========================================================
// TYPES
// =========================================================

interface BowlAndDiceProps {
    phase: BauCuaPhase;
    currentRoll: BauCuaFace[] | null;
    shakeStartAt: number | null;
    shakeDurationMs: number;
    lidProgress: number;
    lidUpdatedAt: number | null;
    isHost: boolean;
    onUpdateLid?: (progress: number) => void;
    onReveal?: () => void;
}

// =========================================================
// FALLBACK CSS COLORS (used when PNG not available)
// =========================================================

const COLORS = {
    dishOuter: "#C9A227",
    dishInner: "#8B6914",
    dishDark: "#5C4A0F",
    dishHighlight: "rgba(255,235,180,0.6)",
    lidTop: "#DC2626",
    lidMid: "#B91C1C",
    lidBottom: "#7F1D1D",
    lidRim: "#5C1515",
    lidHighlight: "rgba(255,180,180,0.4)",
    knobTop: "#FCD34D",
    knobMid: "#F59E0B",
    knobBottom: "#B45309",
    shadowDark: "rgba(0,0,0,0.4)",
    shadowMed: "rgba(0,0,0,0.25)",
};

// =========================================================
// COMPONENT
// =========================================================

export function BowlAndDice({
    phase,
    currentRoll,
    shakeStartAt,
    shakeDurationMs,
    lidProgress,
    lidUpdatedAt,
    isHost,
    onUpdateLid,
    onReveal,
}: BowlAndDiceProps) {
    const stageControls = useAnimation();
    const [displayProgress, setDisplayProgress] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [showSuspenseBanner, setShowSuspenseBanner] = useState(false);
    const [isShaking, setIsShaking] = useState(false);
    const [showRevealFlash, setShowRevealFlash] = useState(false);
    const [assetsLoaded, setAssetsLoaded] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const lastFrameRef = useRef<number>(0);
    const animationFrameRef = useRef<number>(0);
    const targetProgressRef = useRef(0);

    // =========================================================
    // PRELOAD PNG ASSETS
    // =========================================================

    useEffect(() => {
        if (!USE_PNG_ASSETS) {
            setAssetsLoaded(true);
            return;
        }

        let loaded = 0;
        const total = Object.values(ASSETS).length;

        Object.values(ASSETS).forEach((src) => {
            const img = new Image();
            img.onload = () => {
                loaded++;
                if (loaded >= total) setAssetsLoaded(true);
            };
            img.onerror = () => {
                console.warn(`Failed to load: ${src}`);
                loaded++;
                if (loaded >= total) setAssetsLoaded(true);
            };
            img.src = src;
        });
    }, []);

    // =========================================================
    // 60FPS INTERPOLATION FOR SMOOTH LID MOVEMENT
    // =========================================================

    useEffect(() => {
        if (isHost && isDragging) return;
        targetProgressRef.current = lidProgress;

        const interpolate = () => {
            setDisplayProgress((prev) => {
                const target = targetProgressRef.current;
                const diff = target - prev;
                // Lerp with ~0.12 factor for smooth 60fps
                if (Math.abs(diff) < 0.002) return target;
                return prev + diff * 0.12;
            });
            animationFrameRef.current = requestAnimationFrame(interpolate);
        };

        animationFrameRef.current = requestAnimationFrame(interpolate);
        return () => cancelAnimationFrame(animationFrameRef.current);
    }, [lidProgress, isHost, isDragging]);

    // =========================================================
    // SHAKING ANIMATION (rung cả stage wrapper)
    // =========================================================

    useEffect(() => {
        if (phase === "SHAKING" && shakeStartAt) {
            setIsShaking(true);

            const shake = async () => {
                const now = Date.now();
                const elapsed = now - shakeStartAt;
                const remaining = Math.max(0, shakeDurationMs - elapsed);
                const totalIterations = Math.floor(remaining / 100);

                for (let i = 0; i < totalIterations; i++) {
                    const progress = i / totalIterations;
                    // Build up then ease out
                    const easedProgress =
                        progress < 0.6
                            ? Math.pow(progress / 0.6, 0.7)
                            : 1 - Math.pow((progress - 0.6) / 0.4, 2) * 0.3;

                    const intensity = 6 + easedProgress * 10;
                    const rotateIntensity = 1.5 + easedProgress * 3;

                    await stageControls.start({
                        x: [0, -intensity, intensity * 0.8, -intensity * 0.6, intensity * 0.4, 0],
                        y: [0, intensity * 0.4, -intensity * 0.3, intensity * 0.2, 0],
                        rotate: [0, -rotateIntensity, rotateIntensity * 0.7, -rotateIntensity * 0.4, 0],
                        transition: { duration: 0.1, ease: "easeInOut" },
                    });
                }

                await stageControls.start({
                    x: 0,
                    y: 0,
                    rotate: 0,
                    transition: { duration: 0.3, ease: "easeOut" },
                });
            };

            shake().finally(() => setIsShaking(false));
        } else {
            setIsShaking(false);
            stageControls.start({ x: 0, y: 0, rotate: 0 });
        }
    }, [phase, shakeStartAt, shakeDurationMs, stageControls]);

    // =========================================================
    // SUSPENSE BANNER
    // =========================================================

    useEffect(() => {
        if (displayProgress >= 0.75 && displayProgress < 0.9 && phase === "SUSPENSE") {
            setShowSuspenseBanner(true);
            const timer = setTimeout(() => setShowSuspenseBanner(false), 1200);
            return () => clearTimeout(timer);
        }
    }, [displayProgress, phase]);

    // =========================================================
    // REVEAL FLASH EFFECT
    // =========================================================

    useEffect(() => {
        if (phase === "REVEAL") {
            setShowRevealFlash(true);
            const timer = setTimeout(() => setShowRevealFlash(false), 400);
            return () => clearTimeout(timer);
        }
    }, [phase]);

    // =========================================================
    // HOST LID DRAGGING
    // =========================================================

    const handleLidDrag = useCallback(
        (e: React.MouseEvent | React.TouchEvent) => {
            if (!isHost || !containerRef.current) return;
            if (phase !== "SHAKING" && phase !== "SUSPENSE") return;

            const rect = containerRef.current.getBoundingClientRect();
            const clientY = "touches" in e ? e.touches[0]?.clientY ?? 0 : e.clientY;
            const relativeY = (clientY - rect.top) / rect.height;
            const progress = Math.max(0, Math.min(1, relativeY * 1.3));

            const now = performance.now();
            if (now - lastFrameRef.current < 16) return; // ~60fps throttle
            lastFrameRef.current = now;

            setDisplayProgress(progress);
            onUpdateLid?.(progress);
        },
        [isHost, phase, onUpdateLid]
    );

    const handleDragStart = () => {
        if (isHost && (phase === "SHAKING" || phase === "SUSPENSE")) {
            setIsDragging(true);
        }
    };

    const handleDragEnd = () => setIsDragging(false);

    // =========================================================
    // LID TRANSFORM CALCULATIONS
    // =========================================================

    const lidTransforms = useMemo(() => {
        const p = displayProgress;
        return {
            // Lid movement: translateY up + rotateX backwards (hinge at bottom)
            translateY: -p * 100,
            rotateX: -p * 75,
            scale: 1 - p * 0.05,
            // Contact shadow: fade out as lid lifts
            contactShadowOpacity: 0.5 - p * 0.45,
            // Lid shadow: fade and scale
            lidShadowOpacity: 0.4 - p * 0.35,
            lidShadowScale: 1 - p * 0.5,
            lidShadowBlur: p * 8,
        };
    }, [displayProgress]);

    // Visibility states
    const showDice = phase === "REVEAL" || (phase === "SUSPENSE" && displayProgress > 0.5);
    const showSilhouette = !showDice && (phase === "SHAKING" || phase === "SUSPENSE");
    const spotlightIntensity = ["SHAKING", "SUSPENSE", "REVEAL"].includes(phase) ? 1 : 0;
    const stageHeight = STAGE.width / STAGE.aspectRatio;

    // =========================================================
    // RENDER
    // =========================================================

    return (
        <div
            ref={containerRef}
            className="relative w-full select-none overflow-visible"
            style={{ height: "480px" }}
            onMouseMove={isDragging ? handleLidDrag : undefined}
            onMouseUp={handleDragEnd}
            onMouseLeave={handleDragEnd}
            onTouchMove={isDragging ? handleLidDrag : undefined}
            onTouchEnd={handleDragEnd}
        >
            {/* ===== SPOTLIGHT / VIGNETTE ===== */}
            <motion.div
                className="absolute inset-0 pointer-events-none rounded-2xl"
                animate={{ opacity: spotlightIntensity }}
                transition={{ duration: 0.5 }}
                style={{
                    background: `
                        radial-gradient(ellipse 60% 50% at 50% 55%, 
                            transparent 0%, 
                            rgba(0,0,0,0.15) 60%, 
                            rgba(0,0,0,0.4) 100%
                        )
                    `,
                }}
            />

            {/* ===== REVEAL FLASH ===== */}
            <AnimatePresence>
                {showRevealFlash && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.6 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="absolute inset-0 pointer-events-none rounded-2xl"
                        style={{
                            background:
                                "radial-gradient(ellipse at 50% 50%, rgba(255,255,200,0.8) 0%, transparent 70%)",
                        }}
                    />
                )}
            </AnimatePresence>

            {/* ===== CENTERING CONTAINER ===== */}
            <div className="absolute inset-0 flex items-center justify-center" style={{ perspective: "1200px" }}>
                {/* ===== MAIN STAGE WRAPPER (ANIMATED FOR SHAKING) ===== */}
                <motion.div
                    animate={stageControls}
                    className="relative"
                    style={{
                        width: STAGE.width,
                        height: stageHeight,
                        aspectRatio: `${STAGE.aspectRatio}`,
                    }}
                >
                    {/* ===== PNG-BASED LAYERS ===== */}
                    {USE_PNG_ASSETS && assetsLoaded ? (
                        <>
                            {/* Layer 1: Stage Shadow (static) */}
                            <img
                                src={ASSETS.stageShadow}
                                alt=""
                                className="absolute top-1/2 left-1/2 w-full h-full object-contain pointer-events-none"
                                style={{
                                    transform: "translate(-50%, -50%)",
                                    opacity: 0.8,
                                }}
                                draggable={false}
                            />

                            {/* Layer 2: Dish (static) */}
                            <img
                                src={ASSETS.dish}
                                alt=""
                                className="absolute top-1/2 left-1/2 w-full h-full object-contain pointer-events-none"
                                style={{
                                    transform: "translate(-50%, -50%)",
                                }}
                                draggable={false}
                            />

                            {/* Layer 3: Dice Container (inside dish) */}
                            <div
                                className="absolute top-1/2 left-1/2 flex items-center justify-center"
                                style={{
                                    transform: "translate(-50%, -40%)",
                                    zIndex: 5,
                                }}
                            >
                                <AnimatePresence mode="wait">
                                    {/* Revealed dice */}
                                    {showDice && currentRoll && (
                                        <motion.div
                                            key="dice-revealed"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="flex gap-3"
                                        >
                                            {currentRoll.map((face, idx) => (
                                                <motion.div
                                                    key={`dice-${idx}`}
                                                    initial={{ opacity: 0, scale: 0.3, y: 20 }}
                                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                                    transition={{
                                                        delay: idx * 0.1,
                                                        type: "spring",
                                                        stiffness: 500,
                                                        damping: 25,
                                                    }}
                                                    className="relative"
                                                >
                                                    {/* Dice shadow */}
                                                    <div
                                                        className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-12 h-4 rounded-full blur-md"
                                                        style={{ background: COLORS.shadowMed }}
                                                    />
                                                    {/* Dice tile */}
                                                    <div
                                                        className="relative w-[60px] h-[60px] rounded-xl flex items-center justify-center text-3xl"
                                                        style={{
                                                            background: `linear-gradient(145deg, #FFFFFF 0%, #F8F8F8 30%, #E8E8E8 100%)`,
                                                            boxShadow: `
                                                                0 6px 20px ${COLORS.shadowMed},
                                                                inset 0 2px 4px rgba(255,255,255,0.9),
                                                                inset 0 -3px 6px rgba(0,0,0,0.08)
                                                            `,
                                                            border: "2px solid rgba(220,220,220,0.5)",
                                                        }}
                                                    >
                                                        <span className="drop-shadow-sm">{FACE_EMOJI[face]}</span>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </motion.div>
                                    )}

                                    {/* Silhouette dice */}
                                    {showSilhouette && (
                                        <motion.div
                                            key="dice-silhouette"
                                            initial={{ opacity: 0 }}
                                            animate={{
                                                opacity: 0.15,
                                                x: isShaking ? [0, -3, 3, -2, 2, 0] : 0,
                                                y: isShaking ? [0, 2, -2, 1, -1, 0] : 0,
                                            }}
                                            transition={isShaking ? { duration: 0.08, repeat: Infinity } : { duration: 0.3 }}
                                            className="flex gap-3"
                                        >
                                            {[0, 1, 2].map((i) => (
                                                <div
                                                    key={i}
                                                    className="w-14 h-14 rounded-xl"
                                                    style={{
                                                        background: "rgba(30,30,30,0.8)",
                                                        boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
                                                    }}
                                                />
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Layer 4: Contact Shadow (fades with lid lift) */}
                            <img
                                src={ASSETS.contactShadow}
                                alt=""
                                className="absolute top-1/2 left-1/2 w-full h-full object-contain pointer-events-none"
                                style={{
                                    transform: "translate(-50%, -50%)",
                                    opacity: lidTransforms.contactShadowOpacity,
                                    transition: "opacity 0.05s linear",
                                }}
                                draggable={false}
                            />

                            {/* Layer 5: Lid Shadow (scales/fades with lift) */}
                            <img
                                src={ASSETS.lidShadow}
                                alt=""
                                className="absolute top-1/2 left-1/2 w-full h-full object-contain pointer-events-none"
                                style={{
                                    transform: `translate(-50%, -50%) scale(${lidTransforms.lidShadowScale})`,
                                    opacity: lidTransforms.lidShadowOpacity,
                                    filter: `blur(${lidTransforms.lidShadowBlur}px)`,
                                    transition: "opacity 0.05s linear, transform 0.05s linear",
                                }}
                                draggable={false}
                            />

                            {/* Layer 6: Lid (animated) */}
                            <motion.img
                                src={ASSETS.lid}
                                alt=""
                                className={`
                                    absolute top-1/2 left-1/2 w-full h-full object-contain
                                    ${isHost && (phase === "SHAKING" || phase === "SUSPENSE")
                                        ? "cursor-grab active:cursor-grabbing"
                                        : "pointer-events-none"
                                    }
                                `}
                                style={{
                                    // CRITICAL: translateX is always -50% (no drift)
                                    // translateY: -50% base + lift amount
                                    // rotateX: hinge rotation around bottom edge
                                    transform: `
                                        translate(-50%, calc(-50% + ${lidTransforms.translateY}px))
                                        rotateX(${lidTransforms.rotateX}deg)
                                        scale(${lidTransforms.scale})
                                    `,
                                    transformOrigin: "50% 85%", // Hinge point near bottom
                                    transformStyle: "preserve-3d",
                                    zIndex: displayProgress > 0.4 ? 0 : 10,
                                    transition: "none", // Smooth handled by rAF
                                }}
                                onMouseDown={handleDragStart}
                                onTouchStart={handleDragStart}
                                draggable={false}
                            />
                        </>
                    ) : (
                        /* ===== CSS FALLBACK (when PNG not loaded) ===== */
                        <CSSFallbackStage
                            lidTransforms={lidTransforms}
                            displayProgress={displayProgress}
                            showDice={showDice}
                            showSilhouette={showSilhouette}
                            isShaking={isShaking}
                            currentRoll={currentRoll}
                            isHost={isHost}
                            phase={phase}
                            onDragStart={handleDragStart}
                        />
                    )}

                    {/* ===== DRAG HINT (for Host) ===== */}
                    {isHost && (phase === "SHAKING" || phase === "SUSPENSE") && displayProgress < 0.1 && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1, y: [0, 6, 0] }}
                            transition={{ y: { duration: 1.2, repeat: Infinity, ease: "easeInOut" } }}
                            className="absolute bottom-16 left-1/2 -translate-x-1/2
                                text-white/90 text-sm font-semibold
                                px-5 py-2.5 bg-black/40 rounded-full backdrop-blur-sm
                                shadow-lg z-20"
                        >
                            ↓ Kéo xuống để mở ↓
                        </motion.div>
                    )}
                </motion.div>
            </div>

            {/* ===== SUSPENSE BANNER ===== */}
            <AnimatePresence>
                {showSuspenseBanner && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: -10 }}
                        className="absolute top-6 left-1/2 -translate-x-1/2
                            px-6 py-2.5 rounded-full
                            text-white font-bold text-base tracking-wide
                            shadow-xl z-30"
                        style={{
                            background: "linear-gradient(135deg, #F59E0B 0%, #DC2626 100%)",
                            boxShadow: "0 4px 20px rgba(245,158,11,0.4), 0 0 40px rgba(220,38,38,0.2)",
                        }}
                    >
                        <motion.span animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 0.6, repeat: Infinity }}>
                            🔥 Sắp mở!
                        </motion.span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ===== HOST REVEAL BUTTON ===== */}
            <AnimatePresence>
                {isHost && phase === "SUSPENSE" && displayProgress >= 0.75 && onReveal && (
                    <motion.button
                        initial={{ opacity: 0, scale: 0.8, y: 15 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={onReveal}
                        className="absolute bottom-4 left-1/2 -translate-x-1/2
                            px-8 py-3.5 rounded-2xl
                            text-white font-bold text-lg tracking-wide
                            transition-shadow duration-200 z-30"
                        style={{
                            background: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
                            boxShadow: "0 6px 25px rgba(16,185,129,0.45), inset 0 1px 2px rgba(255,255,255,0.2)",
                        }}
                    >
                        🎲 Mở bát
                    </motion.button>
                )}
            </AnimatePresence>

            {/* ===== CONFETTI ON REVEAL ===== */}
            <AnimatePresence>
                {phase === "REVEAL" && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 pointer-events-none overflow-hidden"
                    >
                        {[...Array(24)].map((_, i) => (
                            <motion.div
                                key={i}
                                initial={{ x: "50%", y: "45%", scale: 0, opacity: 1 }}
                                animate={{
                                    x: `${25 + Math.random() * 50}%`,
                                    y: `${15 + Math.random() * 70}%`,
                                    scale: [0, 1.3, 0.9],
                                    opacity: [1, 1, 0],
                                    rotate: Math.random() * 540 - 270,
                                }}
                                transition={{
                                    duration: 1.0 + Math.random() * 0.6,
                                    delay: i * 0.025,
                                    ease: "easeOut",
                                }}
                                className="absolute rounded-full"
                                style={{
                                    width: 5 + Math.random() * 8,
                                    height: 5 + Math.random() * 8,
                                    background: ["#FCD34D", "#EF4444", "#3B82F6", "#22C55E", "#A855F7", "#F97316"][i % 6],
                                }}
                            />
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ===== PHASE INDICATOR ===== */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-20">
                <motion.div
                    layout
                    className={`
                        inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold
                        shadow-md backdrop-blur-sm transition-all duration-300
                        ${phase === "SHAKING" ? "bg-orange-500/90 text-white" : ""}
                        ${phase === "SUSPENSE" ? "bg-amber-500/90 text-white" : ""}
                        ${phase === "REVEAL" ? "bg-emerald-500/90 text-white" : ""}
                        ${["WAITING", "BETTING_OPEN", "BETTING_LOCKED"].includes(phase)
                            ? "bg-white/90 text-gray-600 border border-gray-200"
                            : ""
                        }
                        ${phase === "ROUND_END" ? "bg-violet-500/90 text-white" : ""}
                    `}
                >
                    {phase === "WAITING" && "⏳ Chờ bắt đầu"}
                    {phase === "BETTING_OPEN" && "🎰 Đang đặt cược"}
                    {phase === "BETTING_LOCKED" && "🔒 Đã khóa cược"}
                    {phase === "SHAKING" && (
                        <span className="flex items-center gap-2">
                            <motion.span
                                animate={{ rotate: [0, 12, -12, 8, -8, 0] }}
                                transition={{ duration: 0.4, repeat: Infinity }}
                            >
                                🎲
                            </motion.span>
                            Đang xóc...
                        </span>
                    )}
                    {phase === "SUSPENSE" && "🔮 Chuẩn bị mở..."}
                    {phase === "REVEAL" && "✨ Kết quả!"}
                    {phase === "ROUND_END" && "🏁 Hết ván"}
                </motion.div>
            </div>
        </div>
    );
}

// =========================================================
// CSS FALLBACK COMPONENT (used when PNG assets unavailable)
// =========================================================

interface CSSFallbackProps {
    lidTransforms: {
        translateY: number;
        rotateX: number;
        scale: number;
        contactShadowOpacity: number;
        lidShadowOpacity: number;
        lidShadowScale: number;
    };
    displayProgress: number;
    showDice: boolean;
    showSilhouette: boolean;
    isShaking: boolean;
    currentRoll: BauCuaFace[] | null;
    isHost: boolean;
    phase: BauCuaPhase;
    onDragStart: () => void;
}

function CSSFallbackStage({
    lidTransforms,
    displayProgress,
    showDice,
    showSilhouette,
    isShaking,
    currentRoll,
    isHost,
    phase,
    onDragStart,
}: CSSFallbackProps) {
    return (
        <>
            {/* Cast shadow */}
            <div
                className="absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full blur-2xl"
                style={{
                    width: "280px",
                    height: "50px",
                    background: `radial-gradient(ellipse, ${COLORS.shadowDark} 0%, transparent 70%)`,
                    transform: `translateX(-50%) scaleY(0.4)`,
                    opacity: 0.9,
                }}
            />

            {/* Dish */}
            <div
                className="absolute bottom-8 left-1/2 -translate-x-1/2"
                style={{ width: "300px", height: "150px" }}
            >
                <div
                    className="absolute inset-0 rounded-b-full overflow-hidden"
                    style={{
                        background: `linear-gradient(145deg, ${COLORS.dishOuter} 0%, ${COLORS.dishInner} 35%, ${COLORS.dishDark} 100%)`,
                        boxShadow: `
                            0 8px 30px ${COLORS.shadowMed},
                            inset 0 -12px 30px rgba(0,0,0,0.4),
                            inset 0 6px 15px ${COLORS.dishHighlight}
                        `,
                    }}
                >
                    <div
                        className="absolute top-0 left-0 right-0 h-5"
                        style={{ background: `linear-gradient(180deg, ${COLORS.dishHighlight} 0%, transparent 100%)` }}
                    />
                    <div
                        className="absolute top-4 left-4 right-4 bottom-0 rounded-b-full"
                        style={{
                            background: `radial-gradient(ellipse at 35% 25%, #E5B82A 0%, ${COLORS.dishOuter} 25%, ${COLORS.dishInner} 60%, ${COLORS.dishDark} 100%)`,
                            boxShadow: `inset 0 15px 40px rgba(0,0,0,0.5), inset 0 -5px 15px rgba(255,220,100,0.1)`,
                        }}
                    />
                </div>

                {/* Dice inside dish */}
                <div className="absolute top-10 left-1/2 -translate-x-1/2 flex items-center justify-center gap-3">
                    <AnimatePresence mode="wait">
                        {showDice && currentRoll && (
                            <motion.div key="dice" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                                {currentRoll.map((face, idx) => (
                                    <motion.div
                                        key={idx}
                                        initial={{ opacity: 0, scale: 0.3, y: 20 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        transition={{ delay: idx * 0.1, type: "spring", stiffness: 500, damping: 25 }}
                                        className="relative"
                                    >
                                        <div
                                            className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-12 h-4 rounded-full blur-md"
                                            style={{ background: COLORS.shadowMed }}
                                        />
                                        <div
                                            className="relative w-[60px] h-[60px] rounded-xl flex items-center justify-center text-3xl"
                                            style={{
                                                background: `linear-gradient(145deg, #FFFFFF 0%, #F8F8F8 30%, #E8E8E8 100%)`,
                                                boxShadow: `0 6px 20px ${COLORS.shadowMed}, inset 0 2px 4px rgba(255,255,255,0.9)`,
                                                border: "2px solid rgba(220,220,220,0.5)",
                                            }}
                                        >
                                            <span className="drop-shadow-sm">{FACE_EMOJI[face]}</span>
                                        </div>
                                    </motion.div>
                                ))}
                            </motion.div>
                        )}
                        {showSilhouette && (
                            <motion.div
                                key="silhouette"
                                initial={{ opacity: 0 }}
                                animate={{
                                    opacity: 0.15,
                                    x: isShaking ? [0, -3, 3, -2, 2, 0] : 0,
                                    y: isShaking ? [0, 2, -2, 1, -1, 0] : 0,
                                }}
                                transition={isShaking ? { duration: 0.08, repeat: Infinity } : { duration: 0.3 }}
                                className="flex gap-3"
                            >
                                {[0, 1, 2].map((i) => (
                                    <div
                                        key={i}
                                        className="w-14 h-14 rounded-xl"
                                        style={{ background: "rgba(30,30,30,0.8)", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}
                                    />
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Lid */}
            <motion.div
                className={`
                    absolute bottom-10 left-1/2 origin-bottom
                    ${isHost && (phase === "SHAKING" || phase === "SUSPENSE") ? "cursor-grab active:cursor-grabbing" : ""}
                `}
                style={{
                    width: "280px",
                    height: "200px",
                    transform: `
                        translateX(-50%)
                        translateY(${lidTransforms.translateY}px)
                        rotateX(${lidTransforms.rotateX}deg)
                        scale(${lidTransforms.scale})
                    `,
                    transformStyle: "preserve-3d",
                    zIndex: displayProgress > 0.4 ? 0 : 10,
                }}
                onMouseDown={onDragStart}
                onTouchStart={onDragStart}
            >
                {/* Contact shadow */}
                <div
                    className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full blur-lg"
                    style={{
                        width: "260px",
                        height: "30px",
                        background: COLORS.shadowDark,
                        opacity: lidTransforms.contactShadowOpacity,
                        transform: `scaleY(0.3) scaleX(${lidTransforms.lidShadowScale})`,
                    }}
                />

                {/* Lid body */}
                <div
                    className="absolute inset-0 rounded-t-full overflow-hidden"
                    style={{
                        background: `linear-gradient(165deg, ${COLORS.lidTop} 0%, ${COLORS.lidMid} 25%, ${COLORS.lidBottom} 70%, ${COLORS.lidRim} 100%)`,
                        boxShadow: `
                            0 12px 40px ${COLORS.shadowMed},
                            inset 0 -20px 50px rgba(0,0,0,0.35),
                            inset 0 10px 25px ${COLORS.lidHighlight}
                        `,
                    }}
                >
                    <div
                        className="absolute top-6 left-10 w-28 h-20 rounded-full blur-sm opacity-40"
                        style={{ background: `linear-gradient(135deg, rgba(255,255,255,0.9) 0%, transparent 60%)` }}
                    />
                    <div
                        className="absolute bottom-0 left-0 right-0 h-6"
                        style={{
                            background: `linear-gradient(180deg, ${COLORS.lidBottom} 0%, ${COLORS.lidRim} 100%)`,
                            boxShadow: "inset 0 3px 6px rgba(255,100,100,0.15)",
                        }}
                    />
                </div>

                {/* Knob */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2" style={{ width: "44px", height: "44px" }}>
                    <div
                        className="w-full h-full rounded-full"
                        style={{
                            background: `radial-gradient(ellipse at 30% 25%, ${COLORS.knobTop} 0%, ${COLORS.knobMid} 40%, ${COLORS.knobBottom} 100%)`,
                            boxShadow: `0 5px 15px rgba(0,0,0,0.35), inset 0 3px 6px rgba(255,255,200,0.5)`,
                        }}
                    />
                    <div
                        className="absolute top-1.5 left-2.5 w-5 h-4 rounded-full opacity-70"
                        style={{ background: "linear-gradient(140deg, rgba(255,250,220,0.9), transparent)" }}
                    />
                </div>
            </motion.div>
        </>
    );
}
