// client/src/components/BauCua/types.ts
// Bầu Cua client-side types

export const BauCuaFace = {
    BAU: "BAU",
    CUA: "CUA",
    TOM: "TOM",
    CA: "CA",
    GA: "GA",
    NAI: "NAI",
} as const;

export type BauCuaFace = (typeof BauCuaFace)[keyof typeof BauCuaFace];

export const BAUCUA_FACES: BauCuaFace[] = ["BAU", "CUA", "TOM", "CA", "GA", "NAI"];

export const BauCuaPhase = {
    WAITING: "WAITING",
    BETTING_OPEN: "BETTING_OPEN",
    BETTING_LOCKED: "BETTING_LOCKED",
    SHAKING: "SHAKING",
    SUSPENSE: "SUSPENSE",
    REVEAL: "REVEAL",
    ROUND_END: "ROUND_END",
} as const;

export type BauCuaPhase = (typeof BauCuaPhase)[keyof typeof BauCuaPhase];

export interface BauCuaBets {
    BAU: number;
    CUA: number;
    TOM: number;
    CA: number;
    GA: number;
    NAI: number;
}

export interface BauCuaRound {
    roundNumber: number;
    result: BauCuaFace[];
    totalBets: Record<BauCuaFace, number>;
    timestamp: number;
    // Settlement - điểm từng người ván này
    playerResults?: Array<{
        userId: string;
        username: string;
        displayName: string | null;
        betCount: number;
        hitCount: number;
        roundPoints: number;
    }>;
}

export interface BauCuaChatMessage {
    id: string;
    userId: string | null;
    username: string | null;
    displayName: string | null;
    avatar: string | null;
    content: string;
    type: "text" | "system";
    createdAt: number;
}

export interface BauCuaRoomView {
    id: string;
    code: string;
    name: string;
    gameType: "BAU_CUA";
    hostUserId: string;
    phase: BauCuaPhase;
}

export interface BauCuaPlayerView {
    userId: string;
    username: string;
    displayName: string | null;
    avatar: string | null;
    isReady: boolean;
    isHost: boolean;
    isConnected: boolean;
    // Điểm số
    points: number;
    roundPoints: number;
}

export interface BauCuaRoomState {
    room: BauCuaRoomView;
    players: BauCuaPlayerView[];
    myBets: BauCuaBets;
    totalsByFace: Record<BauCuaFace, number>;
    allPlayerBets: Array<{
        userId: string;
        username: string;
        displayName: string | null;
        bets: BauCuaBets;
    }>;
    currentRoll: BauCuaFace[] | null;
    history: BauCuaRound[];
    roundNumber: number;
    shakeStartAt: number | null;
    shakeDurationMs: number;
    lidProgress: number;
    lidUpdatedAt: number | null;
    bettingEndsAt: number | null;
    revealAt: number | null;
    chat: BauCuaChatMessage[];
    isHost: boolean;
    // Per-player results from last reveal (for admin panel)
    lastRoundResults?: Array<{
        userId: string;
        username: string;
        displayName: string | null;
        betCount: number;
        hitCount: number;
        roundPoints: number;
    }>;
}

// Face emoji mapping
export const FACE_EMOJI: Record<BauCuaFace, string> = {
    BAU: "🍐",
    CUA: "🦀",
    TOM: "🦐",
    CA: "🐟",
    GA: "🐓",
    NAI: "🦌",
};

// Face name in Vietnamese
export const FACE_NAME: Record<BauCuaFace, string> = {
    BAU: "Bầu",
    CUA: "Cua",
    TOM: "Tôm",
    CA: "Cá",
    GA: "Gà",
    NAI: "Nai",
};

// Face colors
export const FACE_COLOR: Record<BauCuaFace, string> = {
    BAU: "bg-green-500",
    CUA: "bg-red-500",
    TOM: "bg-pink-500",
    CA: "bg-blue-500",
    GA: "bg-yellow-500",
    NAI: "bg-amber-700",
};

export const FACE_COLOR_LIGHT: Record<BauCuaFace, string> = {
    BAU: "bg-green-100 border-green-400",
    CUA: "bg-red-100 border-red-400",
    TOM: "bg-pink-100 border-pink-400",
    CA: "bg-blue-100 border-blue-400",
    GA: "bg-yellow-100 border-yellow-400",
    NAI: "bg-amber-100 border-amber-400",
};

// Phase display text
export const PHASE_TEXT: Record<BauCuaPhase, string> = {
    WAITING: "Đang chờ",
    BETTING_OPEN: "Đang đặt cược",
    BETTING_LOCKED: "Đã khóa cược",
    SHAKING: "Đang xóc",
    SUSPENSE: "Sắp mở...",
    REVEAL: "Kết quả",
    ROUND_END: "Hết ván",
};

// Điểm khởi tạo
export const INITIAL_POINTS = 6;

// Kết quả kết thúc phòng
export interface BauCuaFinalSettlement {
    playerId: string;
    username: string;
    displayName: string | null;
    avatar: string | null;
    totalPoints: number;
}
