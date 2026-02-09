import { createMoMoService } from "./momo.service.js";
import { walletService } from "./wallet.service.js";

/**
 * Cronjob: Tự động kiểm tra các giao dịch PENDING với MoMo
 * Chạy định kỳ mỗi 30 giây để check trạng thái giao dịch
 */

let isChecking = false;

export async function checkPendingTransactions() {
    // Tránh chạy nhiều lần cùng lúc
    if (isChecking) {
        console.log("⏳ Transaction check already in progress, skipping...");
        return;
    }

    isChecking = true;

    try {
        // Lấy tất cả giao dịch PENDING (limit 50 để tránh quá tải)
        const pendingTransactions = await walletService.getPendingTransactions(50);

        if (pendingTransactions.length === 0) {
            console.log("✓ No pending transactions to check");
            return;
        }

        console.log(`🔍 Checking ${pendingTransactions.length} pending transactions...`);

        // Khởi tạo MoMo service
        const momoService = createMoMoService({
            partnerCode: process.env.MOMO_PARTNER_CODE || "",
            accessKey: process.env.MOMO_ACCESS_KEY || "",
            secretKey: process.env.MOMO_SECRET_KEY || "",
            endpoint: process.env.MOMO_ENDPOINT || "https://test-payment.momo.vn",
            ipnUrl: process.env.MOMO_IPN_URL || "",
            redirectUrl: process.env.MOMO_REDIRECT_URL || "",
        });

        let completedCount = 0;
        let failedCount = 0;
        let cancelledCount = 0;

        for (const transaction of pendingTransactions) {
            try {
                // Skip nếu không có orderId hoặc requestId
                if (!transaction.momoOrderId || !transaction.momoRequestId) {
                    console.warn(`⚠️  Transaction ${transaction.id} missing MoMo data`);
                    continue;
                }

                // Check xem giao dịch đã quá 30 phút chưa -> cancel
                const createdAt = new Date(transaction.createdAt).getTime();
                const now = Date.now();
                const elapsed = now - createdAt;
                const TIMEOUT_MS = 30 * 60 * 1000; // 30 phút

                if (elapsed > TIMEOUT_MS) {
                    console.log(`⏰ Transaction ${transaction.id} expired, cancelling...`);
                    await walletService.cancelTransaction(transaction.id);
                    cancelledCount++;
                    continue;
                }

                // Query MoMo để check status
                const momoResponse = await momoService.queryTransaction({
                    orderId: transaction.momoOrderId,
                    requestId: transaction.momoRequestId,
                });

                // ResultCode = 0 = thành công
                if (momoResponse.resultCode === 0 && momoResponse.transId) {
                    console.log(`✅ Transaction ${transaction.id} completed via cronjob`);

                    await walletService.completeDeposit({
                        transactionId: transaction.id,
                        momoTransId: String(momoResponse.transId),
                        momoResultCode: momoResponse.resultCode,
                        momoMessage: momoResponse.message,
                    });

                    completedCount++;
                } else if (momoResponse.resultCode !== 9000) {
                    // 9000 = đang chờ thanh toán
                    // Các mã khác = lỗi
                    console.log(`❌ Transaction ${transaction.id} failed, code: ${momoResponse.resultCode}`);

                    await walletService.completeDeposit({
                        transactionId: transaction.id,
                        momoTransId: momoResponse.transId ? String(momoResponse.transId) : "",
                        momoResultCode: momoResponse.resultCode,
                        momoMessage: momoResponse.message,
                    });

                    failedCount++;
                }

                // Delay 500ms giữa các request để tránh rate limit
                await new Promise((resolve) => setTimeout(resolve, 500));
            } catch (error: any) {
                console.error(`Error checking transaction ${transaction.id}:`, error.message);
            }
        }

        console.log(`✅ Check complete: ${completedCount} completed, ${failedCount} failed, ${cancelledCount} cancelled`);
    } catch (error: any) {
        console.error("Cronjob error:", error);
    } finally {
        isChecking = false;
    }
}

/**
 * Khởi động cronjob
 * Chạy mỗi 30 giây
 */
export function startTransactionChecker() {
    // Chạy ngay lần đầu
    checkPendingTransactions();

    // Sau đó chạy mỗi 30 giây
    const INTERVAL_MS = 30 * 1000; // 30 giây

    setInterval(() => {
        checkPendingTransactions();
    }, INTERVAL_MS);

    console.log("🤖 Transaction checker cronjob started (every 30s)");
}
