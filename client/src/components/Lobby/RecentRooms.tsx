import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import { History, Copy, X, Trash2 } from 'lucide-react';
import { Button } from '../ui/button'; // Assuming button exists
import { RecentRoom } from './types';

const STORAGE_KEY = 'kido_recent_rooms';

export function RecentRooms({ onJoin }: { onJoin: (code: string) => void }) {
    const [recent, setRecent] = useState<RecentRoom[]>([]);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setRecent(parsed.slice(0, 5));
                }
            }
        } catch (e) {
            console.error("Failed to parse recent rooms", e);
        }
    }, []);

    const clearRecent = () => {
        localStorage.removeItem(STORAGE_KEY);
        setRecent([]);
    };

    if (recent.length === 0) return null;

    return (
        <Card className="shadow-sm border-white/20 bg-white/40 backdrop-blur-md">
            <CardHeader className="py-3 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <History className="w-4 h-4" />
                    Phòng gần đây
                </CardTitle>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={clearRecent}>
                    <Trash2 className="w-3 h-3 text-muted-foreground" />
                </Button>
            </CardHeader>
            <CardContent className="py-2 px-0">
                <div className="flex flex-col">
                    {recent.map((room) => (
                        <button
                            key={room.code}
                            onClick={() => onJoin(room.code)}
                            className="flex items-center justify-between px-4 py-2 hover:bg-white/50 transition-colors text-left group w-full"
                        >
                            <span className="font-mono font-bold text-primary-700">{room.code}</span>
                            <span className="text-xs text-muted-foreground group-hover:text-primary-600">
                                Vào lại &rarr;
                            </span>
                        </button>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
