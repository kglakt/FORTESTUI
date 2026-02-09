import { Router, type Request } from "express";
import type { WalletLedger } from "@prisma/client";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { createMoMoService } from "./momo.service.js";
import { walletService } from "./wallet.service.js";
import { prisma } from "../prisma.js";
import { env } from "../env.js";
import {
    createMomoTopup,
    processMomoIpn,
    queryMomoOrder,
} from "../payments/momo.topup.service.js";
import { z } from "zod";

const router = Router();

// Khởi tạo MoMo Service (sẽ lấy config từ env)
const getMoMoService = () => {
    const config = {
        partnerCode: env.MOMO_PARTNER_CODE,
        accessKey: env.MOMO_ACCESS_KEY,
        secretKey: env.MOMO_SECRET_KEY,
        endpoint: env.MOMO_BASE_URL,
        ipnUrl: env.MOMO_IPN_URL,
        redirectUrl: env.MOMO_REDIRECT_URL,
    };

    const missing: string[] = [];
    if (!config.partnerCode) missing.push("MOMO_PARTNER_CODE");
    if (!config.accessKey) missing.push("MOMO_ACCESS_KEY");
    if (!config.secretKey) missing.push("MOMO_SECRET_KEY");
    if (!config.ipnUrl) missing.push("MOMO_IPN_URL");
    if (!config.redirectUrl) missing.push("MOMO_REDIRECT_URL");

    if (missing.length > 0) {
        throw new Error(`MoMo configuration is missing: ${missing.join(", ")}`);
    }

    return createMoMoService(config);
};

/**
 * GET /api/wallet/balance
 * Lấy số dư ví của user hiện tại
 */
router.get("/balance", requireAuth, async (req: AuthedRequest, res) => {
    try {
        const userId = req.user!.id;
        const account = await prisma.walletAccount.upsert({
            where: { userId },
            update: {},
            create: { userId, balance: 0 },
        });

        res.json({ balance: account.balance });
    } catch (error: any) {
        console.error("Get balance error:", error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/wallet/transactions
 * Lấy lịch sử giao dịch
 */
router.get("/transactions", requireAuth, async (req: AuthedRequest, res) => {
    try {
        const userId = req.user!.id;
        const limit = parseInt(req.query.limit as string) || 50;
        const page = parseInt(req.query.page as string) || 1;
        const status = (req.query.status as string) || undefined;
        const from = req.query.from ? new Date(req.query.from as string) : undefined;
        const to = req.query.to ? new Date(req.query.to as string) : undefined;

        const where = {
            userId,
            provider: "MOMO" as const,
            ...(status ? { status } : {}),
            ...(from || to
                ? {
                    createdAt: {
                        ...(from ? { gte: from } : {}),
                        ...(to ? { lte: to } : {}),
                    },
                }
                : {}),
        };

        const [orders, totalCount] = await Promise.all([
            prisma.paymentOrder.findMany({
                where,
                orderBy: { createdAt: "desc" },
                take: limit,
                skip: (page - 1) * limit,
            }),
            prisma.paymentOrder.count({ where }),
        ]);

        const ledger = await prisma.walletLedger.findMany({
            where: {
                refType: "MOMO_TOPUP",
                refId: { in: orders.map((o) => o.orderId) },
            },
        });

        const ledgerByOrder = new Map<string, WalletLedger>();
        for (const item of ledger) {
            if (item.refId) {
                ledgerByOrder.set(item.refId, item);
            }
        }

        const transactions = orders.map((order) => {
            const entry = ledgerByOrder.get(order.orderId);
            return {
                id: order.id,
                type: "DEPOSIT",
                amount: order.amount,
                status: order.status,
                description: "Nạp tiền qua MoMo",
                balanceBefore: entry?.balanceBefore ?? 0,
                balanceAfter: entry?.balanceAfter ?? 0,
                createdAt: order.createdAt,
                completedAt: order.paidAt ?? undefined,
                orderId: order.orderId,
            };
        });

        res.json({ transactions, totalCount, page, limit });
    } catch (error: any) {
        console.error("Get transactions error:", error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/wallet/deposit/create
 * Tạo QR code nạp tiền MoMo
 */
const createDepositSchema = z.object({
    amount: z.number().min(env.TOPUP_MIN_AMOUNT).max(env.TOPUP_MAX_AMOUNT),
});

router.post("/deposit/create", requireAuth, async (req: AuthedRequest, res) => {
    try {
        const userId = req.user!.id;
        const { amount } = createDepositSchema.parse(req.body);

        const response = await createMomoTopup(userId, amount);

        res.json({
            success: true,
            transaction: {
                id: response.orderId,
                amount: response.amount,
                status: response.status,
                createdAt: response.createdAt,
                orderId: response.orderId,
            },
            momo: response.momo,
        });
    } catch (error: any) {
        console.error("Create deposit error:", error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * POST /api/wallet/deposit/ipn
 * IPN (Instant Payment Notification) từ MoMo
 * Webhook này MoMo sẽ gọi khi có giao dịch thành công
 */
router.post("/deposit/ipn", async (req, res) => {
    try {
        const ipnData = req.body;
        console.log("📞 MoMo IPN received (legacy endpoint):", ipnData?.orderId);

        const momoService = getMoMoService();
        const isValid = momoService.verifyIPN(ipnData);
        if (!isValid) {
            console.error("❌ Invalid IPN signature");
            return res.status(400).json({ error: "Invalid signature" });
        }

        res.status(204).send();

        setImmediate(async () => {
            try {
                await processMomoIpn(ipnData);
            } catch (error) {
                console.error("IPN handler error:", error);
            }
        });
    } catch (error: any) {
        console.error("IPN handler error:", error);
        res.status(500).json({ error: error.message });
    }
});

/**
 * GET /api/wallet/deposit/check/:transactionId
 * Check trạng thái giao dịch thủ công
 */
router.get("/deposit/check/:transactionId", requireAuth, async (req: AuthedRequest, res) => {
    try {
        const userId = req.user!.id;
        const { transactionId } = req.params;
        const order = await prisma.paymentOrder.findUnique({ where: { orderId: transactionId } });
        if (order && order.userId === userId) {
            if (order.status === "PENDING" || order.status === "AUTHORIZED") {
                await queryMomoOrder(order.orderId);
            }

            const refreshed = await prisma.paymentOrder.findUnique({ where: { orderId: order.orderId } });
            return res.json({
                transaction: {
                    id: refreshed!.id,
                    type: "DEPOSIT",
                    amount: refreshed!.amount,
                    status: refreshed!.status,
                    description: "Nạp tiền qua MoMo",
                    balanceBefore: 0,
                    balanceAfter: 0,
                    createdAt: refreshed!.createdAt,
                    completedAt: refreshed!.paidAt ?? undefined,
                    orderId: refreshed!.orderId,
                },
            });
        }

        const transaction = await walletService.getTransactionHistory(userId, 100);
        const found = transaction.find((t) => t.id === transactionId);

        if (!found || found.userId !== userId) {
            return res.status(404).json({ error: "Transaction not found" });
        }

        if (found.status !== "PENDING") {
            return res.json({ transaction: found });
        }

        res.json({ transaction: found });
    } catch (error: any) {
        console.error("Check transaction error:", error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
