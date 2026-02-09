// client/src/pages/baucua/Bowl3DDemo.tsx
// Trang demo để test Bowl 3D component

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Bowl3D } from "../../components/BauCua/Bowl3D";
import { BauCuaPhase, BauCuaFace, FACE_EMOJI, BAUCUA_FACES } from "../../components/BauCua/types";

export default function Bowl3DDemo() {
    const [phase, setPhase] = useState<BauCuaPhase>("WAITING");
    const [lidProgress, setLidProgress] = useState(0);
    const [isShaking, setIsShaking] = useState(false);
    const [currentRoll, setCurrentRoll] = useState<BauCuaFace[] | null>(null);

    // Random roll
    const randomRoll = (): BauCuaFace[] => {
        return Array.from({ length: 3 }, () =>
            BAUCUA_FACES[Math.floor(Math.random() * BAUCUA_FACES.length)]
        ).filter((f): f is BauCuaFace => f !== undefined);
    };

    // Simulate game flow
    const handleStartGame = () => {
        setPhase("BETTING_OPEN");
        setLidProgress(0);
        setCurrentRoll(null);
    };

    const handleShake = () => {
        setPhase("SHAKING");
        setIsShaking(true);
        setCurrentRoll(randomRoll());

        // Shake for 3 seconds
        setTimeout(() => {
            setIsShaking(false);
            setPhase("SUSPENSE");
        }, 3000);
    };

    const handleReveal = () => {
        setPhase("REVEAL");
        setLidProgress(1);
    };

    const handleReset = () => {
        setPhase("WAITING");
        setLidProgress(0);
        setCurrentRoll(null);
        setIsShaking(false);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-rose-900/90 via-red-800/80 to-orange-900/90 p-8">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-white mb-2">🎲 Bowl 3D Demo</h1>
                    <p className="text-white/70">Test component Bát 3D với model từ Sketchfab</p>
                </div>

                {/* 3D Bowl */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10"
                >
                    <Bowl3D
                        phase={phase}
                        currentRoll={currentRoll}
                        lidProgress={lidProgress}
                        isHost={true}
                        isShaking={isShaking}
                        onUpdateLid={setLidProgress}
                        onReveal={handleReveal}
                    />
                </motion.div>

                {/* Control Panel */}
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10">
                    <h2 className="text-lg font-bold text-white mb-4">🎮 Control Panel</h2>

                    {/* Phase Display */}
                    <div className="flex items-center gap-4 mb-6">
                        <span className="text-white/70">Phase hiện tại:</span>
                        <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-lg font-bold">
                            {phase}
                        </span>
                    </div>

                    {/* Lid Progress Slider */}
                    <div className="mb-6">
                        <label className="text-white/70 text-sm block mb-2">
                            Lid Progress: {(lidProgress * 100).toFixed(0)}%
                        </label>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={lidProgress}
                            onChange={(e) => setLidProgress(parseFloat(e.target.value))}
                            className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={handleStartGame}
                            disabled={phase !== "WAITING"}
                            className="px-4 py-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-500 
                                disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all"
                        >
                            ▶️ Start Game
                        </button>

                        <button
                            onClick={handleShake}
                            disabled={phase !== "BETTING_OPEN"}
                            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-500 
                                disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all"
                        >
                            🎲 Xóc
                        </button>

                        <button
                            onClick={handleReveal}
                            disabled={phase !== "SUSPENSE"}
                            className="px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-500 
                                disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all"
                        >
                            👀 Mở Bát
                        </button>

                        <button
                            onClick={handleReset}
                            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all"
                        >
                            🔄 Reset
                        </button>
                    </div>
                </div>

                {/* Current Roll Display */}
                {currentRoll && (
                    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/10">
                        <h2 className="text-lg font-bold text-white mb-4">🎯 Kết quả (ẩn đến khi reveal)</h2>
                        <div className="flex gap-4 justify-center">
                            {currentRoll.map((face, idx) => (
                                <div
                                    key={idx}
                                    className="w-16 h-16 rounded-xl bg-white/20 flex items-center justify-center text-4xl"
                                >
                                    {FACE_EMOJI[face]}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Instructions */}
                <div className="bg-blue-500/10 backdrop-blur-md rounded-2xl p-6 border border-blue-500/20">
                    <h2 className="text-lg font-bold text-blue-300 mb-3">📖 Hướng dẫn Test</h2>
                    <ol className="list-decimal list-inside space-y-2 text-white/80">
                        <li>Click <strong>Start Game</strong> để bắt đầu</li>
                        <li>Click <strong>Xóc</strong> để lắc bát (3 giây)</li>
                        <li>Kéo thanh <strong>Lid Progress</strong> hoặc kéo chuột trên bát 3D để mở dần</li>
                        <li>Click <strong>Mở Bát</strong> hoặc kéo hết 100% để reveal kết quả</li>
                        <li>Click <strong>Reset</strong> để chơi lại</li>
                    </ol>
                </div>

                {/* Back link */}
                <div className="text-center">
                    <a
                        href="/baucua"
                        className="text-white/70 hover:text-white underline"
                    >
                        ← Quay lại Lobby Bầu Cua
                    </a>
                </div>
            </div>
        </div>
    );
}
