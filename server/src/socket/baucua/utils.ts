// server/src/socket/baucua/utils.ts
// Utility functions for Bầu Cua game

import { BauCuaFace, BAUCUA_FACES, BauCuaBets, BauCuaAuditLog } from "./types.js";

/**
 * Generate a unique room code
 */
export function generateRoomCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

/**
 * Roll 3 dice, returning array of 3 faces
 */
export function rollDice(): BauCuaFace[] {
    const result: BauCuaFace[] = [];
    for (let i = 0; i < 3; i++) {
        const idx = Math.floor(Math.random() * BAUCUA_FACES.length);
        result.push(BAUCUA_FACES[idx]!);
    }
    return result;
}

/**
 * Create empty bets object
 */
export function createEmptyBets(): BauCuaBets {
    return {
        BAU: 0,
        CUA: 0,
        TOM: 0,
        CA: 0,
        GA: 0,
        NAI: 0,
    };
}

/**
 * Create empty totals object
 */
export function createEmptyTotals(): Record<BauCuaFace, number> {
    return {
        BAU: 0,
        CUA: 0,
        TOM: 0,
        CA: 0,
        GA: 0,
        NAI: 0,
    };
}

/**
 * Calculate totals from all player bets
 */
export function calculateTotals(bets: Map<string, BauCuaBets>): Record<BauCuaFace, number> {
    const totals = createEmptyTotals();
    for (const playerBets of bets.values()) {
        for (const face of BAUCUA_FACES) {
            totals[face] += playerBets[face];
        }
    }
    return totals;
}

/**
 * Count how many times a face appears in result
 */
export function countFaceInResult(face: BauCuaFace, result: BauCuaFace[]): number {
    return result.filter(f => f === face).length;
}

/**
 * Calculate winnings for a player based on their bets and roll result
 * Luật: mặt xuất hiện k lần (k>0) → lãi = k × bet; k=0 → thua = -bet
 * netResult = tổng lãi ròng (dương = thắng, âm = thua)
 */
export function calculateWinnings(
    playerBets: BauCuaBets,
    result: BauCuaFace[]
): { totalWin: number; totalLoss: number; netResult: number; details: Record<BauCuaFace, number> } {
    let totalWin = 0;
    let totalLoss = 0;
    const details: Record<BauCuaFace, number> = createEmptyTotals();

    for (const face of BAUCUA_FACES) {
        const betAmount = playerBets[face];
        if (betAmount <= 0) continue;

        const appearances = countFaceInResult(face, result);
        if (appearances > 0) {
            // Lãi ô trúng = k × bet (nhận lại gốc + thưởng, lãi ròng = k × bet)
            const profit = betAmount * appearances;
            totalWin += profit;
            details[face] = profit;
        } else {
            // Thua: mất cược
            totalLoss += betAmount;
            details[face] = -betAmount;
        }
    }

    return {
        totalWin,
        totalLoss,
        netResult: totalWin - totalLoss,
        details,
    };
}

/**
 * Generate unique ID
 */
export function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Audit logger - in production, this should write to a database or log service
 */
const auditLogs: BauCuaAuditLog[] = [];
const MAX_AUDIT_LOGS = 10000;

export function auditLog(entry: Omit<BauCuaAuditLog, "timestamp">): void {
    const log: BauCuaAuditLog = {
        ...entry,
        timestamp: Date.now(),
    };

    auditLogs.push(log);

    // Keep logs bounded
    if (auditLogs.length > MAX_AUDIT_LOGS) {
        auditLogs.shift();
    }

    // Console log for debugging
    console.log(`[BC AUDIT] ${new Date(log.timestamp).toISOString()} | Room: ${log.roomCode} | User: ${log.username} | Action: ${log.action}`);
}

export function getAuditLogs(roomId?: string): BauCuaAuditLog[] {
    if (roomId) {
        return auditLogs.filter(l => l.roomId === roomId);
    }
    return [...auditLogs];
}

/**
 * Sanitize chat message
 */
export function sanitizeChatMessage(message: string): string {
    return message
        .trim()
        .slice(0, 500)
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}
