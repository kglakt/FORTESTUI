// client/src/components/BauCua/Bowl3D.tsx
// 3D Bowl Component với React Three Fiber
// Bowl created with Three.js geometry for full control

import React, { useRef, useState, useEffect, Suspense, Component, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows, Html } from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import { BauCuaFace, FACE_EMOJI, BauCuaPhase } from "./types";

// =========================================================
// WebGL ERROR BOUNDARY + DETECTION
// =========================================================

function isWebGLAvailable(): boolean {
    try {
        const canvas = document.createElement("canvas");
        return !!(
            window.WebGLRenderingContext &&
            (canvas.getContext("webgl") || canvas.getContext("webgl2"))
        );
    } catch {
        return false;
    }
}

interface ErrorBoundaryState {
    hasError: boolean;
}

class WebGLErrorBoundary extends Component<
    { children: ReactNode; fallback: ReactNode },
    ErrorBoundaryState
> {
    state: ErrorBoundaryState = { hasError: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error) {
        console.warn("[Bowl3D] WebGL error caught:", error.message);
    }

    render() {
        if (this.state.hasError) return this.props.fallback;
        return this.props.children;
    }
}

// =========================================================
// TYPES
// =========================================================

interface Bowl3DProps {
    phase: BauCuaPhase;
    currentRoll: BauCuaFace[] | null;
    lidProgress: number; // 0 = closed, 1 = fully open
    isHost: boolean;
    isShaking: boolean;
    roundNumber?: number; // Số ván để đổi màu xúc xắc
    onUpdateLid?: (progress: number) => void;
    onReveal?: () => void;
}

interface BowlModelProps {
    lidProgress: number;
    isShaking: boolean;
    isHost: boolean;
    onDrag: (progress: number) => void;
}

interface DiceProps {
    face: BauCuaFace;
    position: [number, number, number];
    rotation: [number, number, number];
    visible: boolean;
    delay: number;
    roundNumber?: number; // Để đổi màu xúc xắc theo ván
}

// =========================================================
// DICE FACE TEXTURES (Emoji-based for now)
// =========================================================

const FACE_COLORS: Record<BauCuaFace, string> = {
    BAU: "#22c55e",   // Green - Bầu (Gourd)
    CUA: "#ef4444",   // Red - Cua (Crab)  
    TOM: "#f97316",   // Orange - Tôm (Shrimp)
    CA: "#3b82f6",    // Blue - Cá (Fish)
    GA: "#eab308",    // Yellow - Gà (Rooster)
    NAI: "#8b5cf6",   // Purple - Nai (Deer)
};

// =========================================================
// HỆ THỐNG MÀU NGẪU NHIÊN CHO XÚC XẮC - Mỗi ván có màu khác
// =========================================================

// Các màu cơ bản để tạo gradient (đa dạng và khác biệt)
const BASE_COLORS = [
    { h: 142, s: 71, l: 45 },  // Green
    { h: 0, s: 84, l: 60 },    // Red
    { h: 25, s: 95, l: 53 },   // Orange
    { h: 217, s: 91, l: 60 },  // Blue
    { h: 48, s: 96, l: 53 },   // Yellow
    { h: 271, s: 81, l: 56 },  // Purple
    { h: 180, s: 77, l: 47 },  // Cyan
    { h: 330, s: 81, l: 60 },  // Pink
    { h: 85, s: 78, l: 55 },   // Lime
    { h: 199, s: 89, l: 48 },  // Sky Blue
    { h: 15, s: 90, l: 55 },   // Coral
    { h: 280, s: 70, l: 50 },  // Violet
    { h: 160, s: 84, l: 39 },  // Teal
    { h: 45, s: 93, l: 47 },   // Gold
    { h: 350, s: 80, l: 50 },  // Crimson
    { h: 240, s: 70, l: 60 },  // Indigo
];

// Hàm tạo màu HSL thành hex
function hslToHex(h: number, s: number, l: number): string {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

// Hàm pseudo-random dựa trên seed (để cùng roundNumber luôn cho cùng kết quả)
function seededRandom(seed: number): () => number {
    return () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };
}

// Tạo palette màu ngẫu nhiên cho mỗi ván
function generateRandomPalette(roundNumber: number): Record<BauCuaFace, { light: string; dark: string }> {
    const random = seededRandom(roundNumber * 12345 + 67890);

    // Shuffle colors để mỗi ván có thứ tự khác
    const shuffledColors = [...BASE_COLORS].sort(() => random() - 0.5);

    // Thêm độ biến thiên nhỏ để mỗi ván thực sự khác biệt
    const faces: BauCuaFace[] = ["BAU", "CUA", "TOM", "CA", "GA", "NAI"];
    const palette: Record<string, { light: string; dark: string }> = {};

    faces.forEach((face, idx) => {
        const baseColor = shuffledColors[idx % shuffledColors.length]!;
        // Thêm biến thiên ngẫu nhiên
        const hueShift = Math.floor(random() * 30 - 15); // -15 đến +15
        const h = (baseColor.h + hueShift + 360) % 360;
        const s = Math.min(100, Math.max(50, baseColor.s + Math.floor(random() * 20 - 10)));

        // Light version (sáng hơn)
        const lightL = Math.min(75, baseColor.l + 15);
        // Dark version (tối hơn)  
        const darkL = Math.max(25, baseColor.l - 20);

        palette[face] = {
            light: hslToHex(h, s, lightL),
            dark: hslToHex(h, s, darkL),
        };
    });

    return palette as Record<BauCuaFace, { light: string; dark: string }>;
}

// Cache palette theo roundNumber để không tính lại
const paletteCache = new Map<number, Record<BauCuaFace, { light: string; dark: string }>>();

function getRandomPalette(roundNumber: number): Record<BauCuaFace, { light: string; dark: string }> {
    if (!paletteCache.has(roundNumber)) {
        paletteCache.set(roundNumber, generateRandomPalette(roundNumber));
    }
    return paletteCache.get(roundNumber)!;
}

// Legacy: giữ lại cho backward compatibility
const FACE_GRADIENT_COLORS: Record<BauCuaFace, { light: string; dark: string }> = {
    BAU: { light: "#4ade80", dark: "#166534" },
    CUA: { light: "#f87171", dark: "#991b1b" },
    TOM: { light: "#fb923c", dark: "#c2410c" },
    CA: { light: "#60a5fa", dark: "#1e40af" },
    GA: { light: "#facc15", dark: "#a16207" },
    NAI: { light: "#a78bfa", dark: "#5b21b6" },
};

// =========================================================
// DICE TEXTURE GENERATOR
// =========================================================

function createDiceTexture(face: BauCuaFace, roundNumber: number): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;

    // Lấy palette màu ngẫu nhiên theo roundNumber
    const palette = getRandomPalette(roundNumber);
    const colors = palette[face];

    // Gradient background
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 180);
    gradient.addColorStop(0, colors.light);
    gradient.addColorStop(1, colors.dark);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);

    // Border
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 248);

    // Inner glow
    const innerGlow = ctx.createRadialGradient(128, 128, 60, 128, 128, 128);
    innerGlow.addColorStop(0, "rgba(255,255,255,0.2)");
    innerGlow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = innerGlow;
    ctx.fillRect(0, 0, 256, 256);

    // Emoji - larger and centered
    ctx.font = "bold 120px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillText(FACE_EMOJI[face], 128, 135);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
}

// Cache textures - key bao gồm cả face và roundNumber
const textureCache = new Map<string, THREE.CanvasTexture>();

function getDiceTexture(face: BauCuaFace, roundNumber?: number): THREE.CanvasTexture {
    const round = roundNumber ?? 1;
    const cacheKey = `${face}_round${round}`;
    if (!textureCache.has(cacheKey)) {
        textureCache.set(cacheKey, createDiceTexture(face, round));
    }
    return textureCache.get(cacheKey)!;
}

// =========================================================
// 3D DICE COMPONENT - Beautiful textured dice
// =========================================================

function Dice3D({ face, position, rotation, visible, delay, roundNumber }: DiceProps) {
    const meshRef = useRef<any>(null);
    const [show, setShow] = useState(false);
    const texture = getDiceTexture(face, roundNumber);

    useEffect(() => {
        if (visible) {
            const timer = setTimeout(() => setShow(true), delay);
            return () => clearTimeout(timer);
        } else {
            setShow(false);
        }
    }, [visible, delay]);

    // Bounce and spin animation when appearing
    useFrame((state) => {
        if (meshRef.current && show) {
            // Gentle floating rotation
            meshRef.current.rotation.y = rotation[1] + Math.sin(state.clock.elapsedTime * 1.5 + position[0]) * 0.15;
            meshRef.current.rotation.x = rotation[0] + Math.sin(state.clock.elapsedTime * 1.2 + position[2]) * 0.1;
            // Subtle floating up and down
            meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2 + position[0]) * 0.02;
        }
    });

    if (!show) return null;

    return (
        <group position={position}>
            {/* Dice cube with textured faces */}
            <mesh
                ref={meshRef}
                rotation={rotation}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[0.55, 0.55, 0.55]} />
                <meshStandardMaterial
                    map={texture as any}
                    roughness={0.2}
                    metalness={0.1}
                />
            </mesh>

            {/* Subtle glow underneath */}
            <pointLight
                position={[0, -0.2, 0]}
                intensity={0.3}
                color={FACE_COLORS[face]}
                distance={1}
            />
        </group>
    );
}

// =========================================================
// BOWL/LID COMPONENT - Red dome lid like real Vietnamese dice game
// =========================================================

function BowlModel({ lidProgress, isShaking, isHost, onDrag }: BowlModelProps) {
    const bowlRef = useRef<any>(null);
    const { gl } = useThree();

    const [isDragging, setIsDragging] = useState(false);
    const dragStartY = useRef(0);
    const startProgress = useRef(0);

    // Shake animation
    useFrame((state) => {
        if (bowlRef.current) {
            if (isShaking) {
                const time = state.clock.elapsedTime;
                bowlRef.current.rotation.z = Math.sin(time * 30) * 0.06;
                bowlRef.current.position.x = Math.sin(time * 25) * 0.08;
            } else {
                bowlRef.current.rotation.z *= 0.9;
                bowlRef.current.position.x *= 0.9;
            }
        }
    });

    // Bowl lift: starts at Y=0 (on ground covering dice), lifts up
    const bowlLiftY = lidProgress * 3;

    // Handle mouse/touch for host dragging
    const handlePointerDown = (e: any) => {
        if (!isHost) return;
        e.stopPropagation?.();
        setIsDragging(true);
        dragStartY.current = e.clientY || e.point?.y || 0;
        startProgress.current = lidProgress;
        gl.domElement.style.cursor = "grabbing";
    };

    const handlePointerMove = (e: PointerEvent) => {
        if (!isDragging || !isHost) return;
        const deltaY = dragStartY.current - e.clientY;
        const sensitivity = 0.004;
        const newProgress = Math.max(0, Math.min(1, startProgress.current + deltaY * sensitivity));
        onDrag(newProgress);
    };

    const handlePointerUp = () => {
        setIsDragging(false);
        gl.domElement.style.cursor = isHost ? "grab" : "default";
    };

    useEffect(() => {
        if (isHost) {
            window.addEventListener("pointermove", handlePointerMove);
            window.addEventListener("pointerup", handlePointerUp);
            return () => {
                window.removeEventListener("pointermove", handlePointerMove);
                window.removeEventListener("pointerup", handlePointerUp);
            };
        }
    }, [isDragging, isHost]);

    return (
        <group
            ref={bowlRef}
            position={[0, bowlLiftY, 0]}
            onPointerDown={handlePointerDown}
            onPointerEnter={() => { if (isHost) gl.domElement.style.cursor = "grab"; }}
            onPointerLeave={() => { if (!isDragging) gl.domElement.style.cursor = "default"; }}
        >
            {/* Main dome - red ceramic bowl lid */}
            <mesh castShadow position={[0, 0.5, 0]}>
                <sphereGeometry args={[1.35, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
                <meshStandardMaterial
                    color="#C62828"
                    roughness={0.35}
                    metalness={0.15}
                />
            </mesh>

            {/* Top knob base */}
            <mesh position={[0, 1.18, 0]} castShadow>
                <cylinderGeometry args={[0.2, 0.25, 0.12, 24]} />
                <meshStandardMaterial
                    color="#D4AF37"
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>

            {/* Top knob ball */}
            <mesh position={[0, 1.32, 0]} castShadow>
                <sphereGeometry args={[0.15, 24, 24]} />
                <meshStandardMaterial
                    color="#FFD700"
                    roughness={0.15}
                    metalness={0.9}
                />
            </mesh>
        </group>
    )
}

// =========================================================
// LOADING PLACEHOLDER
// =========================================================

function LoadingPlaceholder() {
    return (
        <Html center>
            <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-white/70 text-sm">Đang tải...</span>
            </div>
        </Html>
    );
}

// =========================================================
// MAIN 3D SCENE
// =========================================================

function Scene({
    phase,
    currentRoll,
    lidProgress,
    isHost,
    isShaking,
    roundNumber,
    onUpdateLid
}: Omit<Bowl3DProps, "onReveal">) {
    // Dice visible when bowl is lifted enough (progress > 0.1)
    const showDice = phase === "REVEAL" || (phase === "SUSPENSE" && lidProgress > 0.1);

    // Dice positions on the plate (triangular arrangement)
    const dicePositions: [number, number, number][] = [
        [-0.45, 0.35, 0.25],   // Left dice
        [0.45, 0.35, 0.25],    // Right dice  
        [0, 0.35, -0.35],      // Back dice
    ];

    const diceRotations: [number, number, number][] = [
        [0.2, 0.5, 0.1],
        [-0.15, 0.9, -0.1],
        [0.1, -0.3, 0.2],
    ];

    return (
        <>
            {/* Lighting */}
            <ambientLight intensity={0.5} />
            <directionalLight
                position={[3, 8, 5]}
                intensity={1.5}
                castShadow
                shadow-mapSize={[2048, 2048]}
            />
            <pointLight position={[-3, 4, 3]} intensity={0.5} color="#fff5e6" />
            <spotLight
                position={[0, 6, 0]}
                intensity={1}
                angle={0.6}
                penumbra={0.3}
                castShadow
            />

            {/* Environment for reflections */}
            <Environment preset="studio" />

            {/* Base plate - simple cream ceramic plate */}
            <group position={[0, 0, 0]}>
                {/* Main plate surface */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]} receiveShadow>
                    <circleGeometry args={[1.6, 64]} />
                    <meshStandardMaterial color="#FFF8E7" roughness={0.25} metalness={0.1} />
                </mesh>
                {/* Plate body */}
                <mesh position={[0, 0.05, 0]}>
                    <cylinderGeometry args={[1.6, 1.65, 0.14, 64]} />
                    <meshStandardMaterial color="#F5E6C8" roughness={0.3} metalness={0.1} />
                </mesh>
            </group>

            {/* Dice on the plate (under the bowl) */}
            {currentRoll?.map((face, idx) => {
                const pos = dicePositions[idx];
                const rot = diceRotations[idx];
                if (!pos || !rot) return null;
                return (
                    <Dice3D
                        key={`dice-${idx}-${roundNumber}`}
                        face={face}
                        position={pos}
                        rotation={rot}
                        visible={showDice}
                        delay={idx * 100}
                        roundNumber={roundNumber}
                    />
                );
            })}

            {/* Red bowl/lid - covers the dice */}
            <BowlModel
                lidProgress={lidProgress}
                isShaking={isShaking}
                isHost={isHost}
                onDrag={onUpdateLid || (() => { })}
            />

            {/* Contact shadows - on ground level */}
            <ContactShadows
                position={[0, 0.01, 0]}
                opacity={0.6}
                scale={6}
                blur={2}
            />

            {/* Camera controls */}
            <OrbitControls
                enablePan={false}
                enableZoom={true}
                enableRotate={true}
                minPolarAngle={Math.PI / 5}
                maxPolarAngle={Math.PI / 2.5}
                minDistance={4}
                maxDistance={10}
            />
        </>
    );
}

// =========================================================
// 2D FALLBACK when WebGL is unavailable
// =========================================================

function Bowl2DFallback({
    phase,
    currentRoll,
    isShaking,
}: Pick<Bowl3DProps, "phase" | "currentRoll" | "isShaking">) {
    return (
        <div className="relative w-full h-full flex items-center justify-center">
            {/* Bowl image / emoji representation */}
            <motion.div
                animate={isShaking ? {
                    rotate: [0, -8, 8, -5, 5, 0],
                    x: [0, -6, 6, -3, 3, 0],
                } : undefined}
                transition={isShaking ? { repeat: Infinity, duration: 0.3 } : undefined}
                className="relative"
            >
                {/* Bowl dome */}
                <div className="w-40 h-24 bg-gradient-to-b from-red-600 to-red-800 rounded-t-full 
                    shadow-2xl border-b-4 border-red-900 relative">
                    {/* Knob */}
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 
                        bg-gradient-to-b from-yellow-400 to-yellow-600 rounded-full shadow-lg" />
                    {/* Shine */}
                    <div className="absolute top-3 left-8 w-16 h-8 bg-white/20 rounded-full blur-sm" />
                </div>
                {/* Plate */}
                <div className="w-48 h-4 bg-gradient-to-b from-amber-100 to-amber-200 
                    rounded-b-xl mx-auto shadow-md -mt-1" />
            </motion.div>

            {/* Phase text */}
            {phase === "SHAKING" && (
                <motion.div
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 0.8 }}
                    className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 
                        bg-yellow-500/90 rounded-full text-yellow-900 font-bold text-xs shadow"
                >
                    🎲 Đang xóc...
                </motion.div>
            )}

            {/* Reveal result */}
            {phase === "REVEAL" && currentRoll && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 
                        bg-gray-900/80 backdrop-blur px-4 py-2 rounded-2xl shadow-xl border border-white/10"
                >
                    {currentRoll.map((face, i) => (
                        <motion.span
                            key={i}
                            initial={{ scale: 0, rotate: -180 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ delay: 0.2 + i * 0.1, type: "spring" }}
                            className="text-3xl"
                        >
                            {FACE_EMOJI[face]}
                        </motion.span>
                    ))}
                </motion.div>
            )}
        </div>
    );
}

// =========================================================
// MAIN EXPORT COMPONENT
// =========================================================

export function Bowl3D({
    phase,
    currentRoll,
    lidProgress,
    isHost,
    isShaking,
    roundNumber,
    onUpdateLid,
    onReveal,
}: Bowl3DProps) {
    const [displayProgress, setDisplayProgress] = useState(0);
    const [webglSupported] = useState(() => isWebGLAvailable());

    // Smooth interpolation for lid progress
    useEffect(() => {
        const animate = () => {
            setDisplayProgress(prev => {
                const diff = lidProgress - prev;
                if (Math.abs(diff) < 0.001) return lidProgress;
                return prev + diff * 0.15;
            });
        };
        const interval = setInterval(animate, 16);
        return () => clearInterval(interval);
    }, [lidProgress]);

    // Trigger reveal when fully open
    useEffect(() => {
        if (displayProgress >= 0.95 && phase === "SUSPENSE") {
            onReveal?.();
        }
    }, [displayProgress, phase, onReveal]);

    return (
        <div className="relative w-full h-[400px] rounded-2xl overflow-hidden">
            {/* Background gradient */}
            <div
                className={`absolute inset-0 transition-all duration-500 ${isShaking
                    ? "bg-gradient-to-br from-orange-900/40 via-red-900/30 to-yellow-900/40"
                    : phase === "REVEAL"
                        ? "bg-gradient-to-br from-yellow-900/30 via-orange-900/20 to-red-900/30"
                        : "bg-gradient-to-br from-rose-900/20 via-transparent to-orange-900/20"
                    }`}
            />

            {/* Glow effect when shaking */}
            {isShaking && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{
                        opacity: [0.3, 0.6, 0.3],
                        scale: [1, 1.05, 1]
                    }}
                    transition={{ repeat: Infinity, duration: 0.5 }}
                    className="absolute inset-0 bg-gradient-radial from-yellow-500/30 via-transparent to-transparent"
                    style={{
                        background: "radial-gradient(circle at 50% 60%, rgba(251, 191, 36, 0.3) 0%, transparent 50%)"
                    }}
                />
            )}

            {/* 3D Canvas or 2D Fallback */}
            {webglSupported ? (
                <WebGLErrorBoundary fallback={
                    <Bowl2DFallback phase={phase} currentRoll={currentRoll} isShaking={isShaking} />
                }>
                    <Canvas
                        shadows
                        camera={{ position: [0, 4, 5], fov: 45 }}
                        style={{ background: "transparent" }}
                        onCreated={({ gl }) => {
                            // Reduce context loss likelihood
                            gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
                        }}
                    >
                        <Suspense fallback={<LoadingPlaceholder />}>
                            <Scene
                                phase={phase}
                                currentRoll={currentRoll}
                                lidProgress={displayProgress}
                                isHost={isHost}
                                isShaking={isShaking}
                                roundNumber={roundNumber}
                                onUpdateLid={onUpdateLid}
                            />
                        </Suspense>
                    </Canvas>
                </WebGLErrorBoundary>
            ) : (
                <Bowl2DFallback phase={phase} currentRoll={currentRoll} isShaking={isShaking} />
            )}

            {/* Overlay UI */}
            <div className="absolute inset-0 pointer-events-none">
                {/* Phase indicator */}
                <AnimatePresence>
                    {phase === "SHAKING" && (
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="absolute top-4 left-1/2 -translate-x-1/2 
                                px-4 py-2 bg-yellow-500/90 rounded-full 
                                text-yellow-900 font-bold text-sm shadow-lg"
                        >
                            🎲 Đang xóc...
                        </motion.div>
                    )}

                    {phase === "SUSPENSE" && isHost && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 20 }}
                            className="absolute bottom-4 left-1/2 -translate-x-1/2 
                                px-4 py-2 bg-white/90 rounded-full 
                                text-gray-800 font-medium text-sm shadow-lg"
                        >
                            👆 Kéo chuột lên để mở bát
                        </motion.div>
                    )}

                    {phase === "REVEAL" && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="absolute top-4 left-1/2 -translate-x-1/2 
                                px-6 py-3 bg-gradient-to-r from-yellow-400 to-orange-500 
                                rounded-full text-white font-bold text-lg shadow-xl"
                        >
                            🎉 KẾT QUẢ
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Progress bar for lid opening */}
                {(phase === "SHAKING" || phase === "SUSPENSE") && (
                    <div className="absolute bottom-4 left-4 right-4">
                        <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                            <motion.div
                                className="h-full bg-gradient-to-r from-yellow-400 to-orange-500"
                                style={{ width: `${displayProgress * 100}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Result display */}
            <AnimatePresence>
                {phase === "REVEAL" && currentRoll && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 50, scale: 0.8 }}
                        transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                        className="absolute bottom-16 left-1/2 -translate-x-1/2 
                            flex gap-4 bg-gradient-to-r from-gray-900/80 to-gray-800/80 backdrop-blur-xl 
                            px-8 py-5 rounded-3xl shadow-2xl border border-white/10"
                    >
                        {currentRoll.map((face, idx) => (
                            <motion.div
                                key={idx}
                                initial={{ scale: 0, rotate: -180, y: 50 }}
                                animate={{
                                    scale: 1,
                                    rotate: 0,
                                    y: 0,
                                }}
                                transition={{
                                    delay: 0.4 + idx * 0.15,
                                    type: "spring",
                                    stiffness: 400,
                                    damping: 15
                                }}
                                className="relative"
                            >
                                {/* Glow effect behind */}
                                <motion.div
                                    animate={{
                                        boxShadow: [
                                            `0 0 20px 5px ${FACE_COLORS[face]}50`,
                                            `0 0 30px 10px ${FACE_COLORS[face]}70`,
                                            `0 0 20px 5px ${FACE_COLORS[face]}50`
                                        ]
                                    }}
                                    transition={{ repeat: Infinity, duration: 1.5 }}
                                    className="absolute inset-0 rounded-2xl"
                                />
                                {/* Dice card */}
                                <motion.div
                                    animate={{
                                        y: [0, -5, 0],
                                    }}
                                    transition={{
                                        repeat: Infinity,
                                        duration: 1.5,
                                        delay: idx * 0.2
                                    }}
                                    className="relative w-16 h-16 rounded-2xl flex items-center justify-center text-4xl
                                        border-2 border-white/30"
                                    style={{
                                        background: `linear-gradient(135deg, ${FACE_COLORS[face]}90, ${FACE_COLORS[face]}60)`,
                                        boxShadow: `0 8px 20px ${FACE_COLORS[face]}40`
                                    }}
                                >
                                    {FACE_EMOJI[face]}
                                </motion.div>
                            </motion.div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
