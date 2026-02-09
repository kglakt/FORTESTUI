// client/src/components/BauCua/useSoundEffects.ts
// Sound effects hook for Bầu Cua game

import { useCallback, useRef, useEffect } from "react";

// Sound URLs - using free sound effects
const SOUNDS = {
    // Shake sound - dice rolling
    shake: "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleQkKv/LqsXQbABp85NylhBkBAMnq0qJmIxQAjb2gcUUoGQBckoJfOyYUAE+BdVUvJxkAXYJ6UzMmEwBTfXZTMScWAFZ8d1Q0JBYAWXt5VjIjFAAzWl5LMScXAFFzdVUyJxYAUXN1VTInFgBRc3VVMicWAFFzdVUyJxYA",

    // Reveal sound - lid opening
    reveal: "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleQkKv/LqsXQbABp85NylhBkBAMnq0qJmIxQAjb2gcUUoGQBckoJfOyYUAE+BdVUvJxkAXYJ6UzMmEwBTfXZTMScWAFZ8d1Q0JBYAWXt5VjIjFAAzWl5LMScXAFFzdVUyJxYAUXN1VTInFgBRc3VVMicWAFFzdVUyJxYA",

    // Win sound - celebration
    win: "data:audio/wav;base64,UklGRl4IAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YToIAACAf4CAgYGAgH9/f4CAgH9/f4CAgH5+f4CBgH9+foCAf39/gICBgH5+f4GAf39/gIGAgH5+f4GBf35+gIGAgH9/f4GBf39/gIGAgH9/gIGAf3+AgIF/f3+AgYB/f4CAgYB/f4CAgX9/f4CAgH9/gICAgIB/f4CBgH9/gICAgYB/f4CBgICAgICBgYB/",

    // Bet placed sound
    bet: "data:audio/wav;base64,UklGRl4EAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YToEAAB/f3+AgICAgICBgYGBgYKCgoKCgoKCgoKCgoKBgYGBgYCAgIB/f39/fn5+fn19fX19fX19fX19fn5+f39/gICAgYGBgoKCgoKCgoKCgYGBgICAf39/fn5+fX19fX19fX5+fn9/gICBgYGCgoKCgoKCgoKBgYGAgIB/f39+fn5+fX19fX5+fn9/gICBgYGC",

    // Countdown tick
    tick: "data:audio/wav;base64,UklGRkYBAABXQVZFZm10IBAAAAABAAEARKwAABQAAAEACABkYXRhIgEAAICAgICAgH9/f39/f4CAgICAgICAgICAgH9/f39/f4CAgICAgH9/f39/gICAgICAgH9/f39/f4CAgICAgH9/f39/gICAgICAgH9/f39/f4CAgICAgH9/f39/gICAgICAgH9/f39/f4CAgICAgH9/f39/gICAgICAgH9/f39/f4CAgICAgH9/f39/gICAgICAgH9/",
};

// Audio context for better sound handling
let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
    if (!audioContext) {
        audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContext;
}

// Create oscillator-based sounds for better quality
function createShakeSound(): void {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(150, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.2);

    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.2);
}

function createRevealSound(): void {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(400, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.15);

    gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.3);
}

function createWinSound(): void {
    const ctx = getAudioContext();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

    notes.forEach((freq, i) => {
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(freq, ctx.currentTime);

        const startTime = ctx.currentTime + i * 0.1;
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.4);

        oscillator.start(startTime);
        oscillator.stop(startTime + 0.4);
    });
}

function createBetSound(): void {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(800, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.1);
}

function createTickSound(): void {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(1000, ctx.currentTime);

    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.03);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.03);
}

export interface SoundEffects {
    playShake: () => void;
    playReveal: () => void;
    playWin: () => void;
    playBet: () => void;
    playTick: () => void;
    setEnabled: (enabled: boolean) => void;
    isEnabled: boolean;
}

export function useSoundEffects(): SoundEffects {
    const enabledRef = useRef(true);

    // Initialize audio context on first user interaction
    useEffect(() => {
        const initAudio = () => {
            getAudioContext();
            document.removeEventListener("click", initAudio);
            document.removeEventListener("touchstart", initAudio);
        };
        document.addEventListener("click", initAudio);
        document.addEventListener("touchstart", initAudio);
        return () => {
            document.removeEventListener("click", initAudio);
            document.removeEventListener("touchstart", initAudio);
        };
    }, []);

    const playShake = useCallback(() => {
        if (!enabledRef.current) return;
        try {
            createShakeSound();
        } catch (e) {
            console.warn("Failed to play shake sound:", e);
        }
    }, []);

    const playReveal = useCallback(() => {
        if (!enabledRef.current) return;
        try {
            createRevealSound();
        } catch (e) {
            console.warn("Failed to play reveal sound:", e);
        }
    }, []);

    const playWin = useCallback(() => {
        if (!enabledRef.current) return;
        try {
            createWinSound();
        } catch (e) {
            console.warn("Failed to play win sound:", e);
        }
    }, []);

    const playBet = useCallback(() => {
        if (!enabledRef.current) return;
        try {
            createBetSound();
        } catch (e) {
            console.warn("Failed to play bet sound:", e);
        }
    }, []);

    const playTick = useCallback(() => {
        if (!enabledRef.current) return;
        try {
            createTickSound();
        } catch (e) {
            console.warn("Failed to play tick sound:", e);
        }
    }, []);

    const setEnabled = useCallback((enabled: boolean) => {
        enabledRef.current = enabled;
    }, []);

    return {
        playShake,
        playReveal,
        playWin,
        playBet,
        playTick,
        setEnabled,
        isEnabled: enabledRef.current,
    };
}

export default useSoundEffects;
