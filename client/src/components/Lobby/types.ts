export interface RoomSummary {
    id: string;
    code: string;
    name: string;
    hostName: string; // Display name of admin
    playerCount: number;
    maxPlayers: number;
    status: "WAITING" | "SELECTING" | "PLAYING" | "ENDED";
    locked?: boolean;
}

export interface ActivityItem {
    id: string;
    type: "JOIN" | "WIN" | "START" | "LOCK";
    message: string;
    timestamp: number; // Date.now()
    roomId?: string;
    roomCode?: string;
}

// Interface for Recent Rooms (LocalStorage)
export interface RecentRoom {
    code: string;
    lastJoined: number;
}
