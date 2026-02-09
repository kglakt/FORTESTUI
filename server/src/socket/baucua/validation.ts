// server/src/socket/baucua/validation.ts
// Validation schemas for Bầu Cua events

import { z } from "zod";
import { BAUCUA_FACES } from "./types.js";

export const createBauCuaRoomSchema = z.object({
    roomName: z.string().min(1).max(100),
    bettingDurationMs: z.number().min(10000).max(120000).optional().default(30000),
    suspenseDelayMs: z.number().min(500).max(5000).optional().default(2000),
    shakeDurationMs: z.number().min(1000).max(5000).optional().default(2500),
    maxHistoryRounds: z.number().min(5).max(50).optional().default(10),
});

export const joinBauCuaRoomSchema = z.object({
    roomCode: z.string().min(4).max(10),
});

export const setReadySchema = z.object({
    ready: z.boolean(),
});

export const placeBetSchema = z.object({
    face: z.enum(BAUCUA_FACES as unknown as [string, ...string[]]),
    amount: z.number().int().min(-1000000).max(1000000).refine(val => val !== 0, {
        message: "Amount cannot be 0"
    }),
});

export const updateLidSchema = z.object({
    progress: z.number().min(0).max(1),
});

export const sendChatSchema = z.object({
    message: z.string().min(1).max(500),
});

export const addPointsSchema = z.object({
    targetUserId: z.string().min(1),
    amount: z.number().int().min(1).max(1000), // Tối thiểu 1 điểm, tối đa 1000 điểm mỗi lần
});

export const transferHostSchema = z.object({
    newHostUserId: z.string().min(1),
});

// Rate limiting config
export const BAUCUA_RATE_LIMITS = {
    BET_COOLDOWN_MS: 100,      // Min time between bets
    CHAT_COOLDOWN_MS: 500,     // Min time between chat messages
    LID_UPDATE_COOLDOWN_MS: 16, // ~60fps for lid updates
};
