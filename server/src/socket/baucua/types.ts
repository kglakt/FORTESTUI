// server/src/socket/baucua/types.ts
// Bầu Cua game types - completely isolated from Lô Tô

export const BauCuaFace = {
    BAU: "BAU",       // Bầu (Gourd)
    CUA: "CUA",       // Cua (Crab)
    TOM: "TOM",       // Tôm (Shrimp)
    CA: "CA",         // Cá (Fish)
    GA: "GA",         // Gà (Rooster)
    NAI: "NAI",       // Nai (Deer)
} as const;

export type BauCuaFace = (typeof BauCuaFace)[keyof typeof BauCuaFace];

export const BAUCUA_FACES: BauCuaFace[] = ["BAU", "CUA", "TOM", "CA", "GA", "NAI"];

export const BauCuaPhase = {
    WAITING: "WAITING",             // Đợi người chơi vào + sẵn sàng
    BETTING_OPEN: "BETTING_OPEN",   // Mở đặt cược
    BETTING_LOCKED: "BETTING_LOCKED", // Khóa đặt cược
    SHAKING: "SHAKING",             // Đang xóc
    SUSPENSE: "SUSPENSE",           // Pha hồi hộp trước reveal
    REVEAL: "REVEAL",               // Mở kết quả
    ROUND_END: "ROUND_END",         // Kết thúc ván / chờ ván mới
} as const;

export type BauCuaPhase = (typeof BauCuaPhase)[keyof typeof BauCuaPhase];

export interface BauCuaPlayer {
    userId: string;
    username: string;
    displayName: string | null;
    avatar: string | null;
    isReady: boolean;
    isHost: boolean;
    joinedAt: number;
    lastSeenAt: number;
    isConnected: boolean;
    // Điểm số
    points: number;           // Tổng điểm hiện tại
    lockedBetsCount: number;  // Số ô đã cược ván này (K)
    roundPoints: number;      // Điểm ván hiện tại
}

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
    // Settlement - kết quả từng người ván này
    playerResults?: Array<{
        userId: string;
        username: string;
        displayName: string | null;
        betCount: number;     // Tổng điểm đã cược
        hitCount: number;     // Tổng tiền hoàn (gốc + thưởng) cho ô trúng
        roundPoints: number;  // Lãi ròng = -betCount + hitCount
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

export interface BauCuaRoom {
    id: string;
    code: string;
    name: string;
    gameType: "BAU_CUA";
    hostUserId: string;
    phase: BauCuaPhase;
    players: Map<string, BauCuaPlayer>;
    bets: Map<string, BauCuaBets>; // playerId -> their bets
    totalsByFace: Record<BauCuaFace, number>;
    currentRoll: BauCuaFace[] | null;
    history: BauCuaRound[];
    roundNumber: number;

    // Timing for sync
    shakeStartAt: number | null;
    shakeDurationMs: number;
    lidProgress: number;
    lidUpdatedAt: number | null;
    bettingEndsAt: number | null;
    bettingDurationMs: number;
    suspenseDelayMs: number;
    revealAt: number | null;

    // Chat
    chat: BauCuaChatMessage[];

    // Meta
    createdAt: number;
    maxHistoryRounds: number;
}

// Client views (what gets sent to clients)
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
}

// Audit log entry
export interface BauCuaAuditLog {
    timestamp: number;
    roomId: string;
    roomCode: string;
    userId: string;
    username: string;
    action: string;
    payload?: any;
}

// Kết quả kết thúc phòng - tổng kết điểm
export interface BauCuaFinalSettlement {
    playerId: string;
    username: string;
    displayName: string | null;
    avatar: string | null;
    totalPoints: number;  // Tổng điểm (có thể âm)
    // Nếu < 0: người chơi chung host abs(totalPoints)
    // Nếu > 0: host chung người chơi totalPoints
    // Nếu = 0: không thanh toán
}

// Điểm khởi tạo cho mỗi người chơi (0 - host sẽ cộng thủ công)
export const INITIAL_POINTS = 0;
