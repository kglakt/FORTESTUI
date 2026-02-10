/**
 * DMS Lô Tô - Server
 * © 2026 anh Ba Hưng. All rights reserved.
 */
import http from "http";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "./env.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import authRoutes from "./auth/routes.js";
import leaderboardRoutes from "./http/leaderboard.js";
import uploadRoutes from "./upload.js";
import adminRoutes from "./admin/routes.js";
import walletRoutes from "./wallet/routes.js";
import paymentRoutes from "./payments/routes.js";
import { createIo } from "./socket/io.js";
import { registerSocketHandlers } from "./socket/handlers.js";
import { registerBauCuaHandlers } from "./socket/baucua/index.js";
import { startPaymentReconciler } from "./payments/reconcile.js";
import { prisma } from "./prisma.js";
import bcrypt from "bcrypt";

const app = express();

// SEED: Ensure Default Admin (opt-in)
async function seedAdmin() {
    if (!env.SEED_ADMIN) return;
    try {
        const adminUser = "admin123";
        const exists = await prisma.user.findUnique({ where: { username: adminUser } });
        if (!exists) {
            console.log("⏳ Seeding default admin user (admin123)...");
            const hash = await bcrypt.hash("123123123", 10);
            await prisma.user.create({
                data: {
                    username: adminUser,
                    passwordHash: hash,
                    displayName: "Super Admin",
                    role: "ADMIN"
                }
            });
            console.log("✅ Default admin user created!");
        } else if (exists.role !== "ADMIN") {
            await prisma.user.update({ where: { id: exists.id }, data: { role: "ADMIN" } });
            console.log("✅ Updated admin123 role to ADMIN");
        }
    } catch (e) {
        console.error("❌ Failed to seed admin:", e);
    }
}
seedAdmin();

app.use(cors({
    origin: env.NODE_ENV === "production" ? env.CLIENT_ORIGIN : true,
    credentials: true
}));
app.use(express.json({ limit: "10mb" }));

// Serve uploads statically
// Use process.cwd() to ensure it points to the project root's uploads folder
const UPLOAD_ROOT = path.join(process.cwd(), "uploads");
console.log("Serving uploads from:", UPLOAD_ROOT);
app.use("/uploads", express.static(UPLOAD_ROOT));

app.get("/health", (_req, res) => res.json({ ok: true }));

if (env.NODE_ENV === "development") {
    app.use((req, _res, next) => {
        console.log(`[HTTP] ${req.method} ${req.url}`);
        next();
    });
}

app.use("/auth", authRoutes);
app.use("/leaderboard", leaderboardRoutes);
app.use("/upload", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api", paymentRoutes);

process.on("uncaughtException", (err) => {
    console.error("Uncaught Exception:", err);
});

process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

const server = http.createServer(app);

const io = createIo(server);
registerSocketHandlers(io);     // Lô Tô handlers
registerBauCuaHandlers(io);     // Bầu Cua handlers (isolated)
// Khởi động cronjob đối soát giao dịch MoMo
startPaymentReconciler();


server.listen(env.PORT, "0.0.0.0", () => {
    console.log(`\n\x1b[31m` +
        `  ██████╗ █████╗███████╗    ██╗  ██╗██╗   ██╗███╗   ██╗ ██████╗\n` +
        `  ██╔═══██╗██╔══██╗╚══════╝    ██║  ██║██║   ██║████╗  ██║██╔════╝\n` +
        `  ██████╔╝███████║         ███████║██║   ██║██╔██╗ ██║██║  ███╗\n` +
        `  ██╔═══██╗██╔══██║         ██╔══██║██║   ██║██║╚██╗██║██║   ██║\n` +
        `  ██████╔╝██║  ██║         ██║  ██║╚██████╔╝██║ ╚████║╚██████╔╝\n` +
        `  ╚═════╝ ╚═╝  ╚═╝         ╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═══╝ ╚═════╝\n` +
        `\x1b[0m\x1b[33m` +
        `  ══════════════════════════════════════════════════════\n` +
        `  ║  DMS LÔ TÔ Server  │  © 2026 anh Ba Hưng           ║\n` +
        `  ══════════════════════════════════════════════════════\n` +
        `\x1b[0m\x1b[36m` +
        `  ▶ Port: ${env.PORT}  |  ▶ Status: READY\n` +
        `\x1b[0m`);
    console.log("CWD:", process.cwd());
    console.log("DATABASE_URL:", env.DATABASE_URL);
});
