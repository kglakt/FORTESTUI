// client/src/components/BauCua/BetToast.tsx
// Toast hiển thị cược mới realtime

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FACE_EMOJI, FACE_NAME, BauCuaFace } from "./types";

interface BetNotification {
    id: string;
    face: BauCuaFace;
    amount: number;
    playerName: string;
    timestamp: number;
}

interface BetToastProps {
    onBetPlaced?: (notification: BetNotification) => void;
}

// Global notification queue
let notificationQueue: BetNotification[] = [];
let listeners: ((notifications: BetNotification[]) => void)[] = [];

export function pushBetNotification(face: BauCuaFace, amount: number, playerName: string) {
    const notification: BetNotification = {
        id: `${Date.now()}-${Math.random()}`,
        face,
        amount,
        playerName,
        timestamp: Date.now(),
    };
    notificationQueue = [...notificationQueue.slice(-4), notification];
    listeners.forEach(l => l(notificationQueue));
}

export function BetToast() {
    const [notifications, setNotifications] = useState<BetNotification[]>([]);

    useEffect(() => {
        const listener = (queue: BetNotification[]) => setNotifications(queue);
        listeners.push(listener);

        return () => {
            listeners = listeners.filter(l => l !== listener);
        };
    }, []);

    // Auto remove old notifications
    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            notificationQueue = notificationQueue.filter(n => now - n.timestamp < 3000);
            setNotifications([...notificationQueue]);
        }, 500);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="fixed top-20 right-4 z-50 space-y-2 pointer-events-none">
            <AnimatePresence mode="popLayout">
                {notifications.map(notification => (
                    <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, x: 100, scale: 0.8 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 100, scale: 0.8 }}
                        className="bg-white rounded-xl shadow-lg p-3 flex items-center gap-3 border-l-4 border-yellow-400"
                    >
                        <div className="text-2xl">{FACE_EMOJI[notification.face]}</div>
                        <div>
                            <div className="font-semibold text-gray-800 text-sm">
                                {notification.playerName}
                            </div>
                            <div className="text-xs text-gray-500">
                                đặt <span className="font-bold text-yellow-600">{notification.amount.toLocaleString()}</span> vào {FACE_NAME[notification.face]}
                            </div>
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}
