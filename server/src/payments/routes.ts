import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { env } from "../env.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { createMoMoService } from "../wallet/momo.service.js";
import { createMomoTopup, processMomoIpn, queryMomoOrder } from "./momo.topup.service.js";
import { prisma } from "../prisma.js";

const router = Router();

const createTopupSchema = z.object({
    amount: z.number().int().min(1000),
});

function getClientIp(req: any): string {
    const forwarded = req.headers?.["x-forwarded-for"];
    if (typeof forwarded === "string" && forwarded.length > 0) {
        return forwarded.split(",")[0].trim();
    }
    return req.ip || req.connection?.remoteAddress || "";
}

function isAllowedIp(ip: string): boolean {
    const allowed = env.MOMO_ALLOWED_SOURCE_IPS
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    if (allowed.length === 0) return true;
    return allowed.includes(ip);
}

router.post("/wallet/topup/momo/create", requireAuth, async (req: AuthedRequest, res) => {
    try {
        const { amount } = createTopupSchema.parse(req.body);
        const response = await createMomoTopup(req.user!.id, amount);
        res.json({ success: true, ...response });
    } catch (error: any) {
        const message = error?.message ?? "Failed to create MoMo payment";
        res.status(400).json({ error: message });
    }
});

router.post("/wallet/topup/momo/query/:orderId", requireAuth, async (req: AuthedRequest, res) => {
    try {
        const { orderId } = req.params;
        const order = await prisma.paymentOrder.findUnique({ where: { orderId } });
        if (!order) {
            return res.status(404).json({ error: "Order not found" });
        }
        if (order.userId !== req.user!.id && req.user!.role !== "ADMIN") {
            return res.status(403).json({ error: "Forbidden" });
        }
        const result = await queryMomoOrder(orderId);
        res.json({ success: true, order: result.order });
    } catch (error: any) {
        res.status(500).json({ error: error?.message ?? "Failed to query order" });
    }
});

const webhookLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
});

router.post("/webhooks/momo", webhookLimiter, async (req, res) => {
    try {
        const clientIp = getClientIp(req);
        if (!isAllowedIp(clientIp)) {
            return res.status(403).json({ error: "Forbidden" });
        }

        const momoService = createMoMoService({
            partnerCode: env.MOMO_PARTNER_CODE,
            accessKey: env.MOMO_ACCESS_KEY,
            secretKey: env.MOMO_SECRET_KEY,
            endpoint: env.MOMO_BASE_URL,
            ipnUrl: env.MOMO_IPN_URL,
            redirectUrl: env.MOMO_REDIRECT_URL,
            requestTimeoutMs: env.MOMO_REQUEST_TIMEOUT_MS,
        });

        const payload = req.body ?? {};
        const valid = momoService.verifyIPN(payload);
        if (!valid) {
            return res.status(400).json({ error: "Invalid signature" });
        }

        res.status(204).send();

        setImmediate(async () => {
            try {
                await processMomoIpn(payload);
            } catch (error) {
                console.error("[MOMO][IPN] process error", error);
            }
        });
    } catch (error: any) {
        res.status(500).json({ error: error?.message ?? "Webhook error" });
    }
});

export default router;
