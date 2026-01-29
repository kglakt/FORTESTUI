import React from 'react';
import { RoomList } from './RoomList';
import { ActivityFeed } from './ActivityFeed';
import { RecentRooms } from './RecentRooms';
import { QuickStart } from './QuickStart';

export function BelowFold({ onJoin }: { onJoin: (code: string) => void }) {
    return (
        <div className="content-visibility-auto pb-10">
            {/* Grid for desktop */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">

                {/* Left Column (Main Content) */}
                <div className="col-span-1 xl:col-span-8 space-y-6">
                    {/* Public Rooms List */}
                    <div className="h-[500px]">
                        <RoomList onJoin={onJoin} />
                    </div>
                </div>

                {/* Right Column (Sidebars) */}
                <div className="col-span-1 xl:col-span-4 space-y-6 flex flex-col">
                    {/* Recent Rooms (conditionally renders if has data) */}
                    <RecentRooms onJoin={onJoin} />

                    {/* Quick Start Guide */}
                    <QuickStart />

                    {/* Activity Feed */}
                    <div className="h-[300px] xl:h-[320px]">
                        <ActivityFeed />
                    </div>
                </div>
            </div>
        </div>
    );
}
