import { Router, Request } from "express";
import { prisma } from "../prisma.js";
import { requireAuth, requireAdmin } from "../auth/middleware.js";
import { getIo } from "../socket/io.js";

interface AuthedRequest extends Request {
    user?: { id: string; username: string; role: string };
}

const router = Router();

// Middleware: All routes require admin
router.use(requireAuth, requireAdmin);

// === USERS ===
router.get("/users", async (req, res) => {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const search = req.query.search ? String(req.query.search) : "";
    const skip = (page - 1) * limit;

    try {
        const where: any = {};
        // Only add condition if search is not empty
        if (search && search.trim() !== "") {
            where.username = { contains: search };
        }

        // DEBUG: Force check total users in DB ignoring filters
        const totalInDb = await prisma.user.count();
        console.log(`[UserId: ${(req as any).user?.id}] GET /users. Page: ${page}, Search: "${search}". TotalInDB: ${totalInDb}`);

        const [total, users] = await Promise.all([
            prisma.user.count({ where }),
            prisma.user.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: "desc" }
                // Removed 'select' to fetch all fields to avoid missing field issues, we can filter in map if needed
                // But generally safe to return all for admin (pw hash is excluded usually? No, prisma returns all unless excluded)
            })
        ]);

        // Sanitize return
        const safeUsers = users.map(u => ({
            id: u.id,
            username: u.username,
            displayName: u.displayName,
            role: u.role,
            isBanned: u.isBanned,
            createdAt: u.createdAt
        }));

        res.json({
            data: safeUsers,
            meta: {
                total,
                page,
                limit,
                debugTotal: totalInDb, // Send this to client to see if DB is truly empty
                debugWhere: JSON.stringify(where),
                debugDbUrl: process.env.DATABASE_URL
            }
        });
    } catch (e: any) {
        console.error("[Admin API Error] GET /users:", e);
        res.status(500).json({ error: "Internal Server Error", details: e?.message });
    }
});

router.post("/users/:id/ban", async (req, res) => {
    const { id } = req.params;
    const { banned } = req.body; // true/false

    // Prevent banning self
    const requestingUser = (req as AuthedRequest).user;
    if (id === requestingUser?.id) return res.status(400).json({ error: "cannot_ban_self" });

    await prisma.user.update({
        where: { id },
        data: { isBanned: banned } as any
    });

    // Disconnect user if online
    if (banned) {
        const io = getIo();
        const sockets = await io.fetchSockets();
        for (const s of sockets) {
            if (s.data.userId === id) {
                s.emit("force_disconnect", "Account banned");
                s.disconnect(true);
            }
        }
    }

    res.json({ success: true });
});

// === ROOMS ===
router.get("/rooms", async (req, res) => {
    try {
        // Fetch active rooms from DB
        const rooms = await prisma.room.findMany({
            where: { status: { in: ["LOBBY", "TICKET_SELECT", "IN_GAME"] } },
            include: {
                adminUser: { select: { username: true } },
                members: true
            },
            orderBy: { createdAt: "desc" }
        });

        const mapped = rooms.map(r => ({
            id: r.id,
            code: r.code,
            name: r.name,
            status: r.status,
            host: r.adminUser.username,
            playerCount: r.members.length,
            createdAt: r.createdAt
        }));

        res.json({ data: mapped || [] });
    } catch (e: any) {
        console.error("[Admin API Error] GET /rooms:", e);
        res.status(500).json({ error: "Internal Server Error", details: e?.message });
    }
});

router.post("/rooms/:code/close", async (req, res) => {
    const { code } = req.params;

    const room = await prisma.room.findUnique({ where: { code } });
    if (!room) return res.status(404).json({ error: "not_found" });

    // Update DB
    await prisma.room.update({
        where: { code },
        data: { status: "ENDED" }
    });

    // Notify Socket
    const io = getIo();
    io.to(room.id).emit("room_state", { room: { ...room, status: "ENDED" } });
    io.to(room.id).emit("room_closed", { reason: "Admin forced close" });

    // We don't necessarily need to kick them out of the socket room immediately if we want them to see the message, 
    // but typically yes:
    // io.in(room.id).socketsLeave(room.id); 

    res.json({ success: true });
});

export default router;
