import http from "http";
import { Server } from "socket.io";
import { env } from "../env.js";
import { verifyAccessToken } from "../auth/jwt.js";

let ioInstance: Server | null = null;

export function getIo() {
    if (!ioInstance) throw new Error("Socket.io not initialized");
    return ioInstance;
}

export function createIo(httpServer: http.Server) {
    const io = new Server(httpServer, {
        cors: {
            origin: "*", // Allow all origins for development to fix CORS issues
            methods: ["GET", "POST"]
        }
    });

    ioInstance = io;

    io.use((socket, next) => {
        try {
            const token = (socket.handshake.auth?.token as string | undefined) ?? "";
            if (!token) return next(new Error("unauthorized"));
            const p = verifyAccessToken(token);
            socket.data.userId = p.sub;
            socket.data.username = p.username;
            next();
        } catch {
            next(new Error("unauthorized"));
        }
    });

    return io;
}
