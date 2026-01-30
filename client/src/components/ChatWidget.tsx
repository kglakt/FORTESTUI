// Refactored Chat Widget (Fixed Corner or Drawer)
import { useEffect, useRef, useState } from "react";

import { Button } from "./Button";
import { Input } from "./ui/input";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { STICKER_PACKS } from "../lib/stickers";
import type { Socket } from "socket.io-client";

const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "😡"];

// Helper to determine image URL
const getStickerUrl = (id: string) => {
    for (const pack of STICKER_PACKS) {
        const found = pack.stickers.find(s => s.id === id);
        if (found) return found.url;
    }
    // Fallback if not found in pack (e.g. legacy or error)
    return `/stickers/${id}.svg`;
}

type ChatMsg = {
    id: string;
    type: "text" | "emoji" | "sticker" | "system";
    content: string;
    createdAt: string;
    user: { id: string; username: string; displayName: string | null; avatar: string | null } | null;
};

export function ChatWidget({ socket, messages, className }: { socket: Socket | any, messages: ChatMsg[], className?: string }) {
    const [text, setText] = useState("");
    const [tab, setTab] = useState<"chat" | "sticker">("chat");
    const [selectedPackId, setSelectedPackId] = useState<string>(STICKER_PACKS[0]?.id || "");
    const viewportRef = useRef<HTMLDivElement>(null);

    // Auto scroll
    useEffect(() => {
        if (viewportRef.current) {
            viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
        }
    }, [messages, tab]);

    const sendText = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!text.trim() || !socket) return;
        socket.emit("send_message", {
            type: "text",
            content: text.trim(),
            requestId: crypto.randomUUID()
        });
        setText("");
    };

    const sendSticker = (stickerId: string) => {
        socket?.emit("send_message", { type: "sticker", content: stickerId, requestId: crypto.randomUUID() });
    };

    const sendEmoji = (emoji: string) => {
        socket?.emit("send_message", { type: "emoji", content: emoji, requestId: crypto.randomUUID() });
    };

    const activePack = STICKER_PACKS.find(p => p.id === selectedPackId);

    return (
        <Card className={`flex flex-col h-full shadow-lg border-neutral-200 overflow-hidden ${className}`}>
            <CardHeader className="py-2 px-3 bg-neutral-50/80 border-b border-neutral-200 flex flex-row justify-between items-center space-y-0 shrink-0">
                <CardTitle className="text-xs font-bold text-neutral-700 flex items-center gap-2">
                    💬 Chat
                </CardTitle>
                <div className="flex gap-1">
                    <button
                        onClick={() => setTab("chat")}
                        className={`text-[10px] px-2 py-1 rounded font-bold transition-all ${tab === "chat" ? "bg-white shadow text-black" : "text-neutral-500 hover:bg-neutral-100"}`}
                    >
                        Tin nhắn
                    </button>
                    <button
                        onClick={() => setTab("sticker")}
                        className={`text-[10px] px-2 py-1 rounded font-bold transition-all ${tab === "sticker" ? "bg-white shadow text-black" : "text-neutral-500 hover:bg-neutral-100"}`}
                    >
                        Sticker
                    </button>
                </div>
            </CardHeader>

            <CardContent className="flex-1 p-0 overflow-hidden relative bg-white/60">
                {tab === "chat" ? (
                    <div className="h-full flex flex-col">
                        <div ref={viewportRef} className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                            {messages.map((m) => {
                                // Requirement: Hide system messages like "User joined/left"
                                const isSystem = m.type === "system";
                                if (isSystem) {
                                    const skip = m.content.includes("tham gia phòng") || m.content.includes("rời phòng") || m.content.includes("khóa vé") || m.content.includes("mở khóa") || m.content.includes("đổi vé");
                                    if (skip) return null;

                                    return (
                                        <div key={m.id} className="text-center my-2 animate-in fade-in zoom-in duration-300">
                                            <span className="bg-neutral-100/80 backdrop-blur text-neutral-500 text-[10px] px-3 py-1 rounded-full border border-neutral-200 shadow-sm inline-block">
                                                {m.content}
                                            </span>
                                        </div>
                                    );
                                }

                                return (
                                    <div key={m.id} className="flex items-start gap-2 animate-in slide-in-from-bottom-2 duration-300">
                                        <div className="h-6 w-6 rounded-full bg-gradient-to-br from-neutral-100 to-neutral-200 border flex items-center justify-center text-[10px] shrink-0 mt-1 shadow-sm overflow-hidden relative">
                                            {(() => {
                                                const avatar = m.user?.avatar;
                                                const isUrl = avatar && (avatar.startsWith("http") || avatar.startsWith("/") || avatar.startsWith("data:"));
                                                const initial = (m.user?.displayName || m.user?.username || "?")[0]?.toUpperCase();

                                                return (
                                                    <>
                                                        <span className="absolute inset-0 flex items-center justify-center z-0 font-bold text-neutral-500">
                                                            {!isUrl ? (avatar || initial) : initial}
                                                        </span>
                                                        {isUrl && (
                                                            <img
                                                                src={avatar}
                                                                alt=""
                                                                className="w-full h-full object-cover relative z-10"
                                                                onError={(e) => e.currentTarget.style.display = 'none'}
                                                            />
                                                        )}
                                                    </>
                                                );
                                            })()}
                                        </div>
                                        <div className="flex flex-col max-w-[85%]">
                                            <div className="text-[10px] font-bold text-neutral-600 ml-1 mb-0.5 flex gap-2 items-center">
                                                <span>{m.user?.displayName || m.user?.username || "Ẩn danh"}</span>
                                                <span className="text-[8px] font-normal opacity-50">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>

                                            <div className="text-sm">
                                                {/* Content Render */}
                                                {m.type === "text" && (
                                                    <div className="bg-white/80 backdrop-blur border rounded-2xl rounded-tl-none px-3 py-1.5 shadow-sm break-words text-neutral-800">
                                                        {m.content}
                                                    </div>
                                                )}
                                                {m.type === "emoji" && <span className="text-4xl block leading-none hover:scale-110 transition">{m.content}</span>}
                                                {m.type === "sticker" && (
                                                    <div className="w-20 h-20 transition-transform hover:scale-105 active:scale-95 duration-200 cursor-pointer overflow-hidden rounded-lg">
                                                        <img
                                                            src={getStickerUrl(m.content)}
                                                            alt={m.content}
                                                            className="w-full h-full object-contain drop-shadow-sm"
                                                            loading="lazy"
                                                            onError={(e) => {
                                                                (e.target as HTMLImageElement).style.display = 'none';
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Quick Emoji Bar */}
                        <div className="h-10 border-t bg-neutral-50/50 flex items-center px-2 gap-2 overflow-x-auto no-scrollbar shrink-0">
                            {QUICK_EMOJIS.map(e => (
                                <button key={e} onClick={() => sendEmoji(e)} className="text-xl hover:scale-125 transition active:scale-95 p-1 rounded hover:bg-white/50">
                                    {e}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="h-full flex flex-col">
                        {/* Pack Tabs */}
                        <div className="flex items-center gap-1 p-2 overflow-x-auto no-scrollbar border-b bg-neutral-50/50 shrink-0">
                            {STICKER_PACKS.map(pack => (
                                <button
                                    key={pack.id}
                                    onClick={() => setSelectedPackId(pack.id)}
                                    className={`text-[10px] px-3 py-1.5 rounded-full whitespace-nowrap font-bold transition-all border ${selectedPackId === pack.id
                                        ? "bg-neutral-800 text-white border-neutral-800 shadow-md transform scale-105"
                                        : "bg-white text-neutral-500 border-neutral-200 hover:border-neutral-300"
                                        }`}
                                >
                                    {pack.name}
                                </button>
                            ))}
                        </div>

                        {/* Grid */}
                        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-neutral-50/30">
                            <div className="grid grid-cols-3 gap-3">
                                {activePack?.stickers.map(s => (
                                    <button
                                        key={s.id}
                                        onClick={() => {
                                            sendSticker(s.id);
                                            setTab("chat");
                                        }}
                                        className="aspect-square flex items-center justify-center hover:bg-white rounded-xl transition-all p-2 border border-transparent hover:border-neutral-200 hover:shadow-sm group"
                                    >
                                        <img
                                            src={s.url}
                                            alt={s.id}
                                            className={`w-full h-full object-contain group-hover:scale-110 transition-transform duration-300 ${s.type === 'animated' ? '' : ''}`}
                                            loading="lazy"
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>

            <CardFooter className="p-3 bg-white/80 border-t backdrop-blur-sm shrink-0">
                <form className="flex w-full gap-2 items-center" onSubmit={sendText}>
                    <Input
                        value={text}
                        onChange={e => setText(e.target.value)}
                        placeholder={tab === 'sticker' ? "Chọn sticker..." : "Nhập tin nhắn..."}
                        disabled={tab === 'sticker'}
                        className="h-9 bg-neutral-50 border-neutral-200 focus:bg-white transition-all rounded-full px-4 text-sm"
                    />
                    {tab !== 'sticker' && (
                        <Button type="submit" size="icon" disabled={!text.trim()} className="h-9 w-9 shrink-0 rounded-full bg-neutral-900 text-white hover:bg-black shadow-md hover:shadow-lg transition-all active:scale-95">
                            ➤
                        </Button>
                    )}
                </form>
            </CardFooter>
        </Card>
    );
}
