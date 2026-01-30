import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "./jwt.js";

export type AuthedRequest = Request & { user?: { id: string; username: string; role: string } };

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
    const h = req.headers.authorization;
    if (!h?.startsWith("Bearer ")) return res.status(401).json({ error: "unauthorized" });
    try {
        const token = h.slice("Bearer ".length);
        const p = verifyAccessToken(token);
        req.user = { id: p.sub, username: p.username, role: p.role };
        next();
    } catch {
        return res.status(401).json({ error: "unauthorized" });
    }
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
    // Must run requireAuth first
    if (!req.user) return res.status(401).json({ error: "unauthorized" });
    if (req.user.role !== "ADMIN") return res.status(403).json({ error: "forbidden" });
    next();
}
