// server/src/socket/types.ts

export const ActivityStatus = {
    IN_LOBBY: "IN_LOBBY",
    SELECTING_TICKET: "SELECTING_TICKET",
    TICKET_LOCKED_WAITING: "TICKET_LOCKED_WAITING",
    IN_GAME: "IN_GAME",
    CLAIMED_BINGO: "CLAIMED_BINGO",
    WINNER: "WINNER",
    DISCONNECTED: "DISCONNECTED",
} as const;

export type ActivityStatus = (typeof ActivityStatus)[keyof typeof ActivityStatus];

export const MemberRole = {
    ADMIN: "ADMIN",
    PLAYER: "PLAYER",
} as const;

export type MemberRole = (typeof MemberRole)[keyof typeof MemberRole];

export const RoomStatus = {
    LOBBY: "LOBBY",
    TICKET_SELECT: "TICKET_SELECT",
    IN_GAME: "IN_GAME",
    ENDED: "ENDED",
    INTERMISSION: "INTERMISSION",
} as const;

export type RoomStatus = (typeof RoomStatus)[keyof typeof RoomStatus];

export const ChatType = {
    text: "text",
    emoji: "emoji",
    sticker: "sticker",
    system: "system",
} as const;

export type ChatType = (typeof ChatType)[keyof typeof ChatType];

export type RoomSettings = {
    ticketCount: number;
    playerLimit: number;
    winRule: "ONE_LINE" | "TWO_LINES" | "FULL_HOUSE";
    autoDrawSeconds: number;
    allowMultiWinner: boolean;
};

export type RoomView = {
    id: string;
    code: string;
    name: string;
    status: RoomStatus;
    settings: RoomSettings;
    adminUserId: string;
};

export type PlayerView = {
    user: {
        id: string;
        username: string;
        displayName: string | null;
        avatar: string | null;
    };
    role: MemberRole;
    activityStatus: ActivityStatus;
    lastSeenAt: string;
    lockedTicketId: string | null;
};

export type TicketView = {
    id: string;
    index: number;
    data: number[];
    lockedByUserId: string | null;
};

export type GameView = {
    startedAt: string | null;
    drawnNumbers: number[];
    winnerUserId: string | null;
    winners: string[];
    endedAt: string | null;
    lastNumber: number | null;
};
