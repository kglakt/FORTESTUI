import { z } from "zod";

export const createRoomSchema = z.object({
    adminKey: z.string().optional(),
    roomName: z.string().min(1).max(64),
    ticketCount: z.number().int().min(1).max(200),
    playerLimit: z.number().int().min(2).max(100),
    winRule: z.enum(["ONE_LINE", "TWO_LINES", "FULL_HOUSE"]),
    autoDrawSeconds: z.number().int().min(0).max(30).optional(),
    allowMultiWinner: z.boolean().optional()
});

export const joinRoomSchema = z.object({
    roomCode: z.string().min(3).max(12)
});

export const requestIdSchema = z.object({
    requestId: z.string().min(8).max(128)
});

export const lockTicketSchema = z.object({
    ticketId: z.string().min(5),
    requestId: z.string().min(8).max(128)
});

export const changeTicketSchema = z.object({
    newTicketId: z.string().min(5),
    requestId: z.string().min(8).max(128)
});

export const setStatusSchema = z.object({
    status: z.enum([
        "IN_LOBBY",
        "SELECTING_TICKET",
        "TICKET_LOCKED_WAITING",
        "IN_GAME",
        "CLAIMED_BINGO",
        "WINNER",
        "DISCONNECTED",
        "IDLE"
    ])
});

export const sendMessageSchema = z.object({
    type: z.enum(["text", "emoji", "sticker"]),
    content: z.string().min(1).max(300),
    requestId: z.string().min(8).max(128)
});

export const transferHostSchema = z.object({
    newHostUserId: z.string().min(1),
    requestId: z.string().min(8).max(128)
});
