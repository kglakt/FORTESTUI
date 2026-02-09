// client/src/components/BauCua/WinConfetti.tsx
// Confetti effect khi người chơi thắng

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ConfettiPiece {
    id: number;
    x: number;
    y: number;
    rotation: number;
    scale: number;
    color: string;
    shape: "circle" | "square" | "star";
    delay: number;
}

interface WinConfettiProps {
    show: boolean;
    winAmount?: number;
    onComplete?: () => void;
}

const COLORS = [
    "#FFD700", // Gold
    "#FF6B6B", // Red
    "#4ECDC4", // Teal
    "#45B7D1", // Blue
    "#96CEB4", // Green
    "#FFEAA7", // Yellow
    "#DDA0DD", // Plum
    "#98D8C8", // Mint
    "#F7DC6F", // Sunflower
    "#BB8FCE", // Purple
];

function generateConfetti(count: number): ConfettiPiece[] {
    const shapes: Array<"circle" | "square" | "star"> = ["circle", "square", "star"];
    return Array.from({ length: count }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: -20 - Math.random() * 30,
        rotation: Math.random() * 360,
        scale: 0.5 + Math.random() * 0.8,
        color: COLORS[Math.floor(Math.random() * COLORS.length)] as string,
        shape: shapes[Math.floor(Math.random() * shapes.length)] as "circle" | "square" | "star",
        delay: Math.random() * 0.5,
    }));
}

const ConfettiPieceComponent: React.FC<{ piece: ConfettiPiece }> = ({
    piece,
}) => {
    const renderShape = () => {
        switch (piece.shape) {
            case "circle":
                return (
                    <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: piece.color }}
                    />
                );
            case "square":
                return (
                    <div
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: piece.color }}
                    />
                );
            case "star":
                return (
                    <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill={piece.color}
                    >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                );
        }
    };

    return (
        <motion.div
            initial={{
                x: `${piece.x}vw`,
                y: `${piece.y}vh`,
                rotate: 0,
                scale: 0,
                opacity: 1,
            }}
            animate={{
                x: `${piece.x + (Math.random() - 0.5) * 30}vw`,
                y: "110vh",
                rotate: piece.rotation + Math.random() * 720,
                scale: piece.scale,
                opacity: [1, 1, 1, 0.8, 0],
            }}
            transition={{
                duration: 3 + Math.random() * 2,
                delay: piece.delay,
                ease: [0.25, 0.46, 0.45, 0.94],
            }}
            className="absolute pointer-events-none"
            style={{ zIndex: 9999 }}
        >
            {renderShape()}
        </motion.div>
    );
};

export const WinConfetti: React.FC<WinConfettiProps> = ({
    show,
    winAmount,
    onComplete,
}) => {
    const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
    const [showWinText, setShowWinText] = useState(false);

    useEffect(() => {
        if (show) {
            // Generate confetti pieces
            setConfetti(generateConfetti(80));
            setShowWinText(true);

            // Hide win text after animation
            const textTimer = setTimeout(() => {
                setShowWinText(false);
            }, 3000);

            // Clear confetti and call onComplete
            const confettiTimer = setTimeout(() => {
                setConfetti([]);
                onComplete?.();
            }, 5000);

            return () => {
                clearTimeout(textTimer);
                clearTimeout(confettiTimer);
            };
        }
    }, [show, onComplete]);

    if (!show && confetti.length === 0 && !showWinText) {
        return null;
    }

    return (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
            {/* Confetti pieces */}
            {confetti.map((piece) => (
                <ConfettiPieceComponent key={piece.id} piece={piece} />
            ))}

            {/* Win text overlay */}
            <AnimatePresence>
                {showWinText && winAmount && winAmount > 0 && (
                    <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        transition={{
                            type: "spring",
                            stiffness: 300,
                            damping: 20,
                        }}
                        className="absolute inset-0 flex items-center justify-center"
                    >
                        <div className="relative">
                            {/* Glow effect */}
                            <div className="absolute inset-0 blur-xl bg-yellow-400/50 rounded-full scale-150" />

                            {/* Main text */}
                            <motion.div
                                animate={{
                                    scale: [1, 1.05, 1],
                                }}
                                transition={{
                                    duration: 0.5,
                                    repeat: Infinity,
                                }}
                                className="relative text-center"
                            >
                                <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-yellow-500 to-orange-500 drop-shadow-lg">
                                    🎉 THẮNG! 🎉
                                </div>
                                <div className="mt-2 text-4xl font-bold text-white drop-shadow-lg">
                                    +{winAmount.toLocaleString()} xu
                                </div>
                            </motion.div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Sparkle effects */}
            <AnimatePresence>
                {showWinText && (
                    <>
                        {[...Array(12)].map((_, i) => (
                            <motion.div
                                key={`sparkle-${i}`}
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{
                                    scale: [0, 1, 0],
                                    opacity: [0, 1, 0],
                                }}
                                transition={{
                                    duration: 1.5,
                                    delay: i * 0.15,
                                    repeat: 2,
                                }}
                                className="absolute text-4xl"
                                style={{
                                    left: `${15 + Math.random() * 70}%`,
                                    top: `${15 + Math.random() * 70}%`,
                                }}
                            >
                                ✨
                            </motion.div>
                        ))}
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default WinConfetti;
