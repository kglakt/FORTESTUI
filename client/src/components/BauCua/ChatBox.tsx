// client/src/components/BauCua/ChatBox.tsx
// Chat realtime trong phòng Bầu Cua - Polished UI

import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { BauCuaChatMessage } from "./types";
import { getAvatarType } from "../../lib/utils";

interface ChatBoxProps {
    messages: BauCuaChatMessage[];
    onSendMessage: (message: string) => void;
    currentUserId?: string;
}

// Quick reaction emojis
const QUICK_REACTIONS = ["👍", "🎉", "😂", "🔥", "❤️", "👏"];

export function ChatBox({ messages, onSendMessage, currentUserId }: ChatBoxProps) {
    const [input, setInput] = useState("");
    const [isExpanded, setIsExpanded] = useState(true);
    const [autoScroll, setAutoScroll] = useState(true);
    const [brokenAvatars, setBrokenAvatars] = useState<Set<string>>(new Set());
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const handleAvatarError = useCallback((msgId: string) => {
        setBrokenAvatars(prev => new Set(prev).add(msgId));
    }, []);

    // Smart auto-scroll
    const handleScroll = useCallback(() => {
        const container = messagesContainerRef.current;
        if (!container) return;

        const { scrollTop, scrollHeight, clientHeight } = container;
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 80;
        setAutoScroll(isNearBottom);
    }, []);

    // Auto scroll when new message arrives (only if near bottom)
    useEffect(() => {
        if (isExpanded && autoScroll) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, isExpanded, autoScroll]);

    const handleSend = () => {
        if (input.trim()) {
            onSendMessage(input.trim());
            setInput("");
            setAutoScroll(true);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const sendReaction = (emoji: string) => {
        onSendMessage(emoji);
        setAutoScroll(true);
    };

    const formatTime = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // Separate system messages from chat messages
    const chatMessages = messages.filter(m => m.type === "text");
    const systemMessages = messages.filter(m => m.type === "system");

    return (
        <div className="glass-card rounded-2xl overflow-hidden flex flex-col h-full"
            style={{ background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)" }}>
            {/* Header */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full p-2.5 sm:p-3 bg-gradient-to-r from-gray-50 to-gray-100 flex items-center justify-between 
                    hover:from-gray-100 hover:to-gray-150 transition-all border-b border-gray-100"
            >
                <span className="font-bold text-gray-700 flex items-center gap-2 text-sm">
                    <span>💬</span> Chat phòng
                    {chatMessages.length > 0 && (
                        <span className="text-xs bg-gradient-to-r from-blue-500 to-purple-500 text-white px-2 py-0.5 rounded-full shadow-sm">
                            {chatMessages.length}
                        </span>
                    )}
                </span>
                <motion.span
                    animate={{ rotate: isExpanded ? 0 : 180 }}
                    className="text-gray-400"
                >
                    ▼
                </motion.span>
            </button>

            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: "auto" }}
                        exit={{ height: 0 }}
                        className="overflow-hidden flex-1 flex flex-col"
                    >
                        {/* System log timeline */}
                        {systemMessages.length > 0 && (
                            <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 max-h-20 overflow-y-auto">
                                <div className="flex items-center gap-2 flex-wrap">
                                    {systemMessages.slice(-5).map(msg => (
                                        <span
                                            key={msg.id}
                                            className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full"
                                        >
                                            {msg.content}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Chat Messages */}
                        <div
                            ref={messagesContainerRef}
                            onScroll={handleScroll}
                            className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar min-h-0"
                            style={{ background: "linear-gradient(to bottom, #f9fafb, #ffffff)" }}
                        >
                            {chatMessages.length === 0 ? (
                                <div className="text-center text-gray-400 py-3">
                                    <div className="text-xl mb-1">💬</div>
                                    <div className="text-xs">Chưa có tin nhắn</div>
                                </div>
                            ) : (
                                chatMessages.map(msg => {
                                    const isMe = msg.userId === currentUserId;

                                    return (
                                        <motion.div
                                            key={msg.id}
                                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            className={`flex gap-2 ${isMe ? "flex-row-reverse" : ""}`}
                                        >
                                            {/* Avatar */}
                                            {!isMe && (
                                                <div className="flex-shrink-0">
                                                    {(() => {
                                                        const avatarType = getAvatarType(msg.avatar);
                                                        if (avatarType === "image" && !brokenAvatars.has(msg.id)) {
                                                            return (
                                                                <img
                                                                    src={msg.avatar!}
                                                                    alt=""
                                                                    className="w-8 h-8 rounded-full object-cover shadow-sm ring-2 ring-white"
                                                                    onError={() => handleAvatarError(msg.id)}
                                                                />
                                                            );
                                                        }
                                                        if (avatarType === "emoji") {
                                                            return (
                                                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 
                                                                    flex items-center justify-center text-lg shadow-sm ring-2 ring-white">
                                                                    {msg.avatar}
                                                                </div>
                                                            );
                                                        }
                                                        return (
                                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 
                                                                flex items-center justify-center text-white text-xs font-bold shadow-sm ring-2 ring-white">
                                                                {(msg.displayName || msg.username || "?").charAt(0).toUpperCase()}
                                                            </div>
                                                        );
                                                    })()}
                                                </div>
                                            )}

                                            {/* Message bubble */}
                                            <div className={`max-w-[75%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                                                {!isMe && (
                                                    <div className="text-xs text-gray-500 mb-1 ml-2 font-medium">
                                                        {msg.displayName || msg.username}
                                                    </div>
                                                )}
                                                <div className={`
                                                    px-4 py-2 rounded-2xl text-sm shadow-sm
                                                    ${isMe
                                                        ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-md"
                                                        : "bg-white text-gray-800 rounded-bl-md border border-gray-100"
                                                    }
                                                `}>
                                                    {msg.content}
                                                </div>
                                                <div className={`text-[10px] text-gray-400 mt-1 ${isMe ? "mr-2" : "ml-2"}`}>
                                                    {formatTime(msg.createdAt)}
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Scroll to bottom indicator */}
                        {!autoScroll && chatMessages.length > 0 && (
                            <motion.button
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                onClick={() => {
                                    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
                                    setAutoScroll(true);
                                }}
                                className="absolute bottom-24 left-1/2 -translate-x-1/2 px-3 py-1 
                                    bg-blue-500 text-white text-xs rounded-full shadow-lg"
                            >
                                ↓ Tin mới
                            </motion.button>
                        )}

                        {/* Quick reactions */}
                        <div className="px-2 py-1 border-t border-gray-100 flex gap-0.5 justify-center">
                            {QUICK_REACTIONS.map(emoji => (
                                <button
                                    key={emoji}
                                    onClick={() => sendReaction(emoji)}
                                    className="w-7 h-7 rounded-full hover:bg-gray-100 transition-colors text-sm
                                        hover:scale-110 active:scale-95"
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>

                        {/* Input */}
                        <div className="p-2 border-t border-gray-100 flex gap-1.5 bg-white">
                            <input
                                type="text"
                                value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Nhập tin nhắn..."
                                maxLength={500}
                                className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs 
                                    focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-300
                                    bg-gray-50 hover:bg-white transition-colors"
                            />
                            <button
                                onClick={handleSend}
                                disabled={!input.trim()}
                                className={`
                                    px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
                                    ${input.trim()
                                        ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:shadow-lg hover:scale-105"
                                        : "bg-gray-100 text-gray-400 cursor-not-allowed"
                                    }
                                `}
                            >
                                Gửi
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
