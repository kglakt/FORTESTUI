import crypto from "crypto";
import { prisma } from "../prisma.js";
import { env } from "../env.js";
import { createMoMoService } from "../wallet/momo.service.js";

const PROVIDER = "MOMO";
const REF_TYPE = "MOMO_TOPUP";
const DIRECTION_CREDIT = "CREDIT";

function jsonStringifySafe(value: unknown): string {
    try {
        return JSON.stringify(value ?? {});
    } catch {
        return "{}";
    }
}

function toInt(value: unknown): number {
    if (typeof value === "number") return Math.trunc(value);
    if (typeof value === "string") return Math.trunc(Number(value));
    return 0;
}

function buildOrderId(): string {
    return `ORDER_${crypto.randomUUID()}`;
}

function buildRequestId(): string {
    return `REQ_${crypto.randomUUID()}`;
}

function buildEventKey(payload: Record<string, any>): string {
    const transId = payload?.transId;
    if (transId) return String(transId);
    const raw = jsonStringifySafe(payload);
    return crypto.createHash("sha256").update(raw).digest("hex");
}

function getMoMoService() {
    return createMoMoService({
        partnerCode: env.MOMO_PARTNER_CODE,
        accessKey: env.MOMO_ACCESS_KEY,
        secretKey: env.MOMO_SECRET_KEY,
        endpoint: env.MOMO_BASE_URL,
        ipnUrl: env.MOMO_IPN_URL,
        redirectUrl: env.MOMO_REDIRECT_URL,
        requestTimeoutMs: env.MOMO_REQUEST_TIMEOUT_MS,
    });
}

export async function createMomoTopup(userId: string, amount: number) {
    if (!Number.isFinite(amount)) {
        throw new Error("Invalid amount");
    }

    if (amount < env.TOPUP_MIN_AMOUNT || amount > env.TOPUP_MAX_AMOUNT) {
        throw new Error(`Amount must be between ${env.TOPUP_MIN_AMOUNT} and ${env.TOPUP_MAX_AMOUNT}`);
    }

    const orderId = buildOrderId();
    const requestId = buildRequestId();

    const order = await prisma.paymentOrder.create({
        data: {
            userId,
            orderId,
            requestId,
            amount,
            provider: PROVIDER,
            status: "PENDING",
        },
    });

    try {
        const momoService = getMoMoService();
        const momoResponse = await momoService.createQRPayment({
            orderId,
            requestId,
            amount,
            orderInfo: `Topup ${amount.toLocaleString("vi-VN")} VND`,
            extraData: jsonStringifySafe({ userId, orderId }),
        });

        await prisma.paymentOrder.update({
            where: { id: order.id },
            data: {
                rawCreateResponse: jsonStringifySafe(momoResponse),
            },
        });

        return {
            orderId: order.orderId,
            requestId: order.requestId,
            amount: order.amount,
            status: order.status,
            createdAt: order.createdAt,
            momo: {
                qrCodeUrl: momoResponse.qrCodeUrl,
                payUrl: momoResponse.payUrl,
                deeplink: momoResponse.deeplink,
                applink: momoResponse.applink,
            },
        };
    } catch (error: any) {
        await prisma.paymentOrder.update({
            where: { id: order.id },
            data: {
                status: "FAILED",
                failureCode: error?.code ? String(error.code) : null,
                failureMessage: error?.message ?? "Failed to create MoMo payment",
            },
        });
        throw error;
    }
}

export async function recordMomoCreateFailure(orderId: string, error: { code?: string; message?: string }) {
    await prisma.paymentOrder.update({
        where: { orderId },
        data: {
            status: "FAILED",
            failureCode: error.code ?? null,
            failureMessage: error.message ?? "Failed to create MoMo payment",
        },
    });
}

export async function processMomoIpn(payload: Record<string, any>) {
    const eventKey = buildEventKey(payload);

    try {
        await prisma.paymentWebhookEvent.create({
            data: {
                provider: PROVIDER,
                eventKey,
                payloadJson: jsonStringifySafe(payload),
            },
        });
    } catch (error: any) {
        if (error?.code === "P2002") {
            return { status: "DUPLICATE" };
        }
        throw error;
    }

    const orderId = payload?.orderId ? String(payload.orderId) : "";
    const resultCode = toInt(payload?.resultCode);
    const amount = toInt(payload?.amount);
    const message = payload?.message ? String(payload.message) : "";
    const transId = payload?.transId ? String(payload.transId) : null;

    if (!orderId) {
        await markWebhookFailed(eventKey, "Missing orderId in payload");
        return { status: "INVALID" };
    }

    const order = await prisma.paymentOrder.findUnique({ where: { orderId } });
    if (!order) {
        await markWebhookFailed(eventKey, `Order not found: ${orderId}`);
        return { status: "NOT_FOUND" };
    }

    await prisma.paymentOrder.update({
        where: { orderId },
        data: {
            rawIpnPayload: jsonStringifySafe(payload),
        },
    });

    if (order.amount !== amount) {
        await markWebhookFailed(eventKey, `Amount mismatch: expected ${order.amount} got ${amount}`);
        return { status: "AMOUNT_MISMATCH" };
    }

    if (payload?.partnerCode && payload.partnerCode !== env.MOMO_PARTNER_CODE) {
        await markWebhookFailed(eventKey, "Partner code mismatch");
        return { status: "PARTNER_MISMATCH" };
    }

    if (resultCode === 0) {
        await creditWalletFromMomo(orderId, transId ?? "", amount, payload);
        await markWebhookProcessed(eventKey);
        return { status: "SUCCEEDED" };
    }

    if (resultCode === 9000) {
        await prisma.paymentOrder.update({
            where: { orderId },
            data: {
                status: "AUTHORIZED",
                momoTransId: transId,
                failureCode: String(resultCode),
                failureMessage: message,
            },
        });
        await markWebhookProcessed(eventKey);
        return { status: "AUTHORIZED" };
    }

    await prisma.paymentOrder.update({
        where: { orderId },
        data: {
            status: "FAILED",
            momoTransId: transId,
            failureCode: String(resultCode),
            failureMessage: message,
        },
    });
    await markWebhookProcessed(eventKey);
    return { status: "FAILED" };
}

export async function queryMomoOrder(orderId: string) {
    const order = await prisma.paymentOrder.findUnique({ where: { orderId } });
    if (!order) {
        throw new Error("Order not found");
    }

    const momoService = getMoMoService();
    const momoResponse = await momoService.queryTransaction({
        orderId: order.orderId,
        requestId: order.requestId,
    });

    await prisma.paymentOrder.update({
        where: { orderId },
        data: {
            rawQueryResponse: jsonStringifySafe(momoResponse),
        },
    });

    const resultCode = toInt(momoResponse.resultCode);
    if (resultCode === 0 && momoResponse.transId) {
        await creditWalletFromMomo(order.orderId, String(momoResponse.transId), order.amount, momoResponse);
    } else if (resultCode !== 9000) {
        await prisma.paymentOrder.update({
            where: { orderId },
            data: {
                status: "FAILED",
                momoTransId: momoResponse.transId ? String(momoResponse.transId) : null,
                failureCode: String(momoResponse.resultCode),
                failureMessage: momoResponse.message,
            },
        });
    }

    const refreshed = await prisma.paymentOrder.findUnique({ where: { orderId } });
    return { order: refreshed, momo: momoResponse };
}

export async function reconcilePendingOrders(limit: number) {
    const RECONCILE_MIN_AGE_MS = 5 * 60 * 1000;   // Only check orders older than 5 min
    const EXPIRE_AGE_MS = 30 * 60 * 1000;          // Expire orders older than 30 min
    const cutoff = new Date(Date.now() - RECONCILE_MIN_AGE_MS);

    const pending = await prisma.paymentOrder.findMany({
        where: {
            status: { in: ["PENDING", "AUTHORIZED"] },
            provider: PROVIDER,
            createdAt: { lt: cutoff },
        },
        orderBy: { createdAt: "asc" },
        take: limit,
    });

    let completed = 0;
    let failed = 0;
    let expired = 0;

    for (const order of pending) {
        try {
            // Auto-expire orders older than 30 minutes that MoMo never confirmed
            const age = Date.now() - order.createdAt.getTime();
            if (age > EXPIRE_AGE_MS && order.status === "PENDING") {
                // Still query MoMo one last time before expiring
                try {
                    await queryMomoOrder(order.orderId);
                    const refreshed = await prisma.paymentOrder.findUnique({ where: { orderId: order.orderId } });
                    if (refreshed?.status === "SUCCEEDED") { completed++; continue; }
                    if (refreshed?.status === "FAILED") { failed++; continue; }
                } catch { /* proceed to expire */ }

                await prisma.paymentOrder.update({
                    where: { orderId: order.orderId },
                    data: { status: "EXPIRED", failureMessage: "Order expired after 30 minutes" },
                });
                expired++;
                continue;
            }

            await queryMomoOrder(order.orderId);
            const refreshed = await prisma.paymentOrder.findUnique({ where: { orderId: order.orderId } });
            if (refreshed?.status === "SUCCEEDED") {
                completed++;
            } else if (refreshed?.status === "FAILED") {
                failed++;
            }
        } catch (error) {
            console.error(`[MOMO][reconcile] order=${order.orderId} error=${(error as Error).message}`);
        }
    }

    return { checked: pending.length, completed, failed, expired };
}

export async function creditWalletFromMomo(orderId: string, transId: string, amount: number, payload: unknown) {
    return await prisma.$transaction(async (tx) => {
        const order = await tx.paymentOrder.findUnique({ where: { orderId } });
        if (!order) {
            throw new Error("Order not found");
        }

        if (order.status === "SUCCEEDED") {
            return { status: "ALREADY_PROCESSED" };
        }

        const existingLedger = await tx.walletLedger.findUnique({
            where: {
                refType_refId_direction: {
                    refType: REF_TYPE,
                    refId: orderId,
                    direction: DIRECTION_CREDIT,
                },
            },
        });

        if (existingLedger) {
            await tx.paymentOrder.update({
                where: { orderId },
                data: {
                    status: "SUCCEEDED",
                    momoTransId: transId || order.momoTransId,
                    paidAt: order.paidAt ?? new Date(),
                },
            });
            return { status: "ALREADY_PROCESSED" };
        }

        const wallet = await tx.walletAccount.upsert({
            where: { userId: order.userId },
            update: {},
            create: { userId: order.userId, balance: 0 },
        });

        const balanceBefore = wallet.balance;
        const balanceAfter = balanceBefore + amount;

        await tx.walletLedger.create({
            data: {
                userId: order.userId,
                refType: REF_TYPE,
                refId: orderId,
                direction: DIRECTION_CREDIT,
                amount,
                balanceBefore,
                balanceAfter,
                metaJson: jsonStringifySafe({ transId, payload }),
            },
        });

        await tx.walletAccount.update({
            where: { userId: order.userId },
            data: { balance: balanceAfter },
        });

        await tx.wallet.upsert({
            where: { userId: order.userId },
            update: { balance: balanceAfter },
            create: { userId: order.userId, balance: balanceAfter },
        });

        await tx.paymentOrder.update({
            where: { orderId },
            data: {
                status: "SUCCEEDED",
                momoTransId: transId || order.momoTransId,
                paidAt: new Date(),
                failureCode: null,
                failureMessage: null,
            },
        });

        return { status: "SUCCEEDED", balanceAfter };
    });
}

async function markWebhookProcessed(eventKey: string) {
    await prisma.paymentWebhookEvent.update({
        where: { eventKey },
        data: { processed: true, processedAt: new Date() },
    });
}

async function markWebhookFailed(eventKey: string, message: string) {
    await prisma.paymentWebhookEvent.update({
        where: { eventKey },
        data: { processed: true, processedAt: new Date(), errorMessage: message },
    });
}
