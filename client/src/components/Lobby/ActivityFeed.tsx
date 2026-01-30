import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import { getSocket } from '../../lib/socket';
import { ActivityItem } from './types';
import { Activity, Trophy, UserPlus, PlayCircle, Lock } from 'lucide-react';
import { Button } from '../ui/button';
import { Trash2 } from 'lucide-react';

export function ActivityFeed() {
    const [activities, setActivities] = useState<ActivityItem[]>([]);

    useEffect(() => {
        let socket: any;
        const init = async () => {
            try {
                socket = await getSocket();

                // EVENT MISSING: Proposal 'activity_feed_update'
                socket.on("activity_feed_update", (item: ActivityItem) => {
                    setActivities(prev => [item, ...prev].slice(0, 50));
                });
            } catch (e) {
                console.warn("Socket init failed in ActivityFeed");
            }
        };
        init();

        return () => {
            socket?.off("activity_feed_update");
        };
    }, []);

    const clearHistory = () => {
        setActivities([]);
    };

    const getIcon = (type: ActivityItem['type']) => {
        switch (type) {
            case 'WIN': return <Trophy className="w-4 h-4 text-yellow-500" />;
            case 'JOIN': return <UserPlus className="w-4 h-4 text-blue-500" />;
            case 'START': return <PlayCircle className="w-4 h-4 text-green-500" />;
            case 'LOCK': return <Lock className="w-4 h-4 text-orange-500" />;
            default: return <Activity className="w-4 h-4 text-gray-500" />;
        }
    };

    return (
        <Card className="h-full flex flex-col shadow-sm border-white/20 bg-white/40 backdrop-blur-md">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-lg text-primary-700 flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    Hoạt động
                </CardTitle>
                {activities.length > 0 && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-red-500"
                        onClick={clearHistory}
                        title="Xóa lịch sử"
                    >
                        <Trash2 className="w-4 h-4" />
                    </Button>
                )}
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
                <div className="h-full overflow-y-auto custom-scrollbar px-4 pb-2">
                    {activities.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-4 text-center">
                            <Activity className="w-8 h-8 opacity-20 mb-2" />
                            <p className="text-sm">Chưa có hoạt động mới.</p>
                            <p className="text-xs text-red-400 mt-2 opacity-70">
                                * REALTIME: Cần event server 'activity_feed_update'
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3 pt-2">
                            {activities.map((item, idx) => (
                                <div 
                                    key={item.id} 
                                    className="flex gap-3 text-sm items-start animate-up group p-2 rounded-lg hover:bg-white/40 transition-colors"
                                    style={{ animationDelay: `${idx * 50}ms` }}
                                >
                                    <div className="mt-0.5 shrink-0 bg-white/80 p-1 rounded-full shadow-sm group-hover:scale-110 transition-transform">
                                        {getIcon(item.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-gray-800 break-words leading-tight">
                                            {item.message}
                                        </p>
                                        <span className="text-xs text-muted-foreground">
                                            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
