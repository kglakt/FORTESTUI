import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth } from "../auth/middleware.js";
import { isoWeekKey, monthKey } from "../utils/time.js";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
    const schema = z.object({
        period: z.enum(["weekly", "monthly"])
    });
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: "invalid_input" });

    const now = new Date();
    const period = parsed.data.period;

    // Filter by createdAt range (ISO week or month)
    let start: Date;
    let end: Date;

    if (period === "weekly") {
        const [y, w] = isoWeekKey(now).split("-W").map(Number);
        if (!y || !w) return res.status(500).json({ error: "time_calc_failed" });
        // start of ISO week
        const d = new Date(Date.UTC(y, 0, 4)); // week 1 contains Jan 4
        const day = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() - day + 1);
        d.setUTCDate(d.getUTCDate() + (w - 1) * 7);
        start = d;
        end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 7);
    } else {
        const mk = monthKey(now); // YYYY-MM
        const [yy, mm] = mk.split("-").map(Number);
        if (!yy || !mm) return res.status(500).json({ error: "time_calc_failed" });
        start = new Date(Date.UTC(yy, mm - 1, 1));
        end = new Date(Date.UTC(yy, mm, 1));
    }

    const rows = await prisma.winRecord.groupBy({
        by: ["userId"],
        where: { createdAt: { gte: start, lt: end } },
        _count: { _all: true },
        orderBy: { _count: { id: "desc" } },
        take: 10
    });

    const userIds = rows.map((r: any) => r.userId);
    const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, displayName: true, username: true, avatar: true }
    });
    const map = new Map(users.map((u: any) => [u.id, u]));

    const result = rows.map((r: any) => ({
        userId: r.userId,
        count: r._count._all,
        user: map.get(r.userId) ?? null
    }));

    return res.json({ period, start, end, top: result });
});

export default router;
