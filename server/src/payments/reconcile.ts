import cron from "node-cron";
import { env } from "../env.js";
import { reconcilePendingOrders } from "./momo.topup.service.js";

export function startPaymentReconciler() {
    const schedule = env.PAYMENT_RECONCILE_CRON;

    cron.schedule(schedule, async () => {
        try {
            const result = await reconcilePendingOrders(50);
            console.log(`[MOMO][reconcile] checked=${result.checked} completed=${result.completed} failed=${result.failed} expired=${result.expired}`);
        } catch (error) {
            console.error("[MOMO][reconcile] error", error);
        }
    });

    console.log(`[MOMO][reconcile] cron started (${schedule})`);
}
