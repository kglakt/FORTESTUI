import { Router } from "express";
import bcrypt from "bcrypt";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "./jwt.js";
import { requireAuth, type AuthedRequest } from "./middleware.js";
import { env } from "../env.js";

const router = Router();

const registerSchema = z.object({
    username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/),
    password: z.string().min(8).max(128),
    displayName: z.string().min(1).max(64).optional(),
    avatar: z.string().min(1).max(512).optional()
});

const loginSchema = z.object({
    username: z.string().min(1),
    password: z.string().min(1)
});

router.post("/register", async (req, res) => {
    try {
        const parsed = registerSchema.safeParse(req.body);
        if (!parsed.success) return res.status(400).json({ error: "invalid_input", details: parsed.error.flatten() });

        const { username, password, displayName, avatar } = parsed.data;

        const existing = await prisma.user.findUnique({ where: { username } });
        if (existing) return res.status(409).json({ error: "username_taken" });

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { username, passwordHash, displayName, avatar }
        });

        const payload = { sub: user.id, username: user.username, role: user.role };
        const accessToken = signAccessToken(payload);
        const refreshToken = signRefreshToken(payload);
        const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
        await prisma.user.update({ where: { id: user.id }, data: { refreshTokenHash } });

        return res.json({
            user: { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar, role: user.role },
            accessToken,
            refreshToken
        });
    } catch (error) {
        console.error("Register error:", error);
        return res.status(500).json({ error: "internal_server_error" });
    }
});

const loginLimiter = rateLimit({
    windowMs: 60_000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false
});

// router.post("/login", loginLimiter, async (req, res) => {
router.post("/login", async (req, res) => {
    try {
        console.log("Login attempt:", req.body);
        const parsed = loginSchema.safeParse(req.body);
        if (!parsed.success) {
            console.log("Login validation failed:", parsed.error);
            return res.status(400).json({ error: "invalid_input" });
        }

        const { username, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { username } });
        if (!user) return res.status(401).json({ error: "Sai tài khoản hoặc mật khẩu vui lòng kiểm tra lại hoặc liên hệ admin để được reset mật khẩu" });

        if (user.isBanned) return res.status(403).json({ error: "Tài khoản của bạn đã bị khóa." });

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return res.status(401).json({ error: "Sai tài khoản hoặc mật khẩu vui lòng kiểm tra lại hoặc liên hệ admin để được reset mật khẩu" });

        const payload = { sub: user.id, username: user.username, role: user.role };
        const accessToken = signAccessToken(payload);
        const refreshToken = signRefreshToken(payload);
        const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
        await prisma.user.update({ where: { id: user.id }, data: { refreshTokenHash } });

        return res.json({
            user: { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar, role: user.role },
            accessToken,
            refreshToken
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ error: "internal_server_error" });
    }
});

router.post("/refresh", async (req, res) => {
    const schema = z.object({ refreshToken: z.string().min(10) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "invalid_input" });

    try {
        const p = verifyRefreshToken(parsed.data.refreshToken);
        const user = await prisma.user.findUnique({ where: { id: p.sub } });
        if (!user?.refreshTokenHash) return res.status(401).json({ error: "unauthorized" });

        const ok = await bcrypt.compare(parsed.data.refreshToken, user.refreshTokenHash);
        if (!ok) return res.status(401).json({ error: "unauthorized" });

        const payload = { sub: user.id, username: user.username, role: user.role };
        const accessToken = signAccessToken(payload);

        // rotate refresh token
        const refreshToken = signRefreshToken(payload);
        const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
        await prisma.user.update({ where: { id: user.id }, data: { refreshTokenHash } });

        return res.json({ accessToken, refreshToken });
    } catch {
        return res.status(401).json({ error: "unauthorized" });
    }
});

router.get("/me", requireAuth, async (req: AuthedRequest, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return res.status(401).json({ error: "unauthorized" });
    return res.json({ user: { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar, role: user.role } });
});

router.post("/setup-admin", requireAuth, async (req: AuthedRequest, res) => {
    const { adminKey } = req.body;
    // Allow the requested key explicitly, or fall back to env var
    if (adminKey !== "HUNGDEPTRAISO1" && adminKey !== env.ADMIN_KEY) return res.status(403).json({ error: "invalid_key" });

    await prisma.user.update({
        where: { id: req.user!.id },
        data: { role: "ADMIN" }
    });
    return res.json({ success: true });
});

export default router;
