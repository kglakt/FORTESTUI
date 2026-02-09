import { prisma } from "../prisma.js";

/**
 * Wallet Service
 * Quản lý ví tiền và giao dịch của người dùng
 */

export interface CreateTransactionParams {
    userId: string;
    type: "DEPOSIT" | "WITHDRAW" | "BET" | "WIN" | "REFUND";
    amount: number;
    description?: string;
    momoData?: {
        requestId?: string;
        orderId?: string;
        message?: string;
    };
}

export interface CompleteTransactionParams {
    transactionId: string;
    momoTransId: string;
    momoResultCode: number;
    momoMessage?: string;
}

export class WalletService {
    /**
     * Lấy hoặc tạo ví cho user
     */
    async getOrCreateWallet(userId: string) {
        let wallet = await prisma.wallet.findUnique({
            where: { userId },
        });

        if (!wallet) {
            wallet = await prisma.wallet.create({
                data: {
                    userId,
                    balance: 0,
                },
            });
        }

        const account = await prisma.walletAccount.findUnique({
            where: { userId },
        });

        if (!account) {
            await prisma.walletAccount.create({
                data: {
                    userId,
                    balance: wallet.balance,
                },
            });
        } else if (account.balance !== wallet.balance) {
            await prisma.walletAccount.update({
                where: { userId },
                data: { balance: wallet.balance },
            });
        }

        return wallet;
    }

    /**
     * Lấy số dư ví
     */
    async getBalance(userId: string): Promise<number> {
        const wallet = await this.getOrCreateWallet(userId);
        return wallet.balance;
    }

    /**
     * Tạo giao dịch mới (PENDING)
     */
    async createTransaction(params: CreateTransactionParams) {
        const { userId, type, amount, description, momoData } = params;

        const wallet = await this.getOrCreateWallet(userId);

        const transaction = await prisma.transaction.create({
            data: {
                userId,
                type,
                amount,
                balanceBefore: wallet.balance,
                balanceAfter: wallet.balance, // Sẽ update khi complete
                status: "PENDING",
                description,
                momoRequestId: momoData?.requestId,
                momoOrderId: momoData?.orderId,
                momoMessage: momoData?.message,
            },
        });

        return transaction;
    }

    /**
     * Hoàn thành giao dịch nạp tiền và cộng vào ví
     */
    async completeDeposit(params: CompleteTransactionParams) {
        const { transactionId, momoTransId, momoResultCode, momoMessage } = params;

        // Kiểm tra giao dịch đã tồn tại chưa
        const transaction = await prisma.transaction.findUnique({
            where: { id: transactionId },
        });

        if (!transaction) {
            throw new Error("Transaction not found");
        }

        if (transaction.status !== "PENDING") {
            throw new Error(`Transaction already ${transaction.status}`);
        }

        // Kiểm tra momoTransId đã được sử dụng chưa (tránh duplicate)
        const existingMomoTrans = await prisma.transaction.findUnique({
            where: { momoTransId },
        });

        if (existingMomoTrans && existingMomoTrans.id !== transactionId) {
            throw new Error("MoMo transaction already processed");
        }

        const status = momoResultCode === 0 ? "COMPLETED" : "FAILED";

        if (status === "COMPLETED") {
            // Cộng tiền vào ví
            const wallet = await prisma.wallet.findUnique({
                where: { userId: transaction.userId },
            });

            if (!wallet) {
                throw new Error("Wallet not found");
            }

            const newBalance = wallet.balance + transaction.amount;

            // Update transaction và wallet trong transaction
            await prisma.$transaction([
                prisma.wallet.update({
                    where: { userId: transaction.userId },
                    data: { balance: newBalance },
                }),
                prisma.walletAccount.upsert({
                    where: { userId: transaction.userId },
                    update: { balance: newBalance },
                    create: { userId: transaction.userId, balance: newBalance },
                }),
                prisma.transaction.update({
                    where: { id: transactionId },
                    data: {
                        status,
                        balanceAfter: newBalance,
                        momoTransId,
                        momoResultCode,
                        momoMessage,
                        completedAt: new Date(),
                    },
                }),
            ]);

            console.log(`✅ Deposit completed: User ${transaction.userId} +${transaction.amount} VND`);
        } else {
            // Giao dịch thất bại
            await prisma.transaction.update({
                where: { id: transactionId },
                data: {
                    status,
                    momoTransId,
                    momoResultCode,
                    momoMessage,
                    completedAt: new Date(),
                },
            });

            console.log(`❌ Deposit failed: User ${transaction.userId}, Code: ${momoResultCode}`);
        }

        return await prisma.transaction.findUnique({
            where: { id: transactionId },
        });
    }

    /**
     * Trừ tiền từ ví (dùng cho BET, WITHDRAW)
     */
    async deductBalance(userId: string, amount: number, type: "BET" | "WITHDRAW", description?: string) {
        const wallet = await this.getOrCreateWallet(userId);

        if (wallet.balance < amount) {
            throw new Error("Insufficient balance");
        }

        const newBalance = wallet.balance - amount;

        const [updatedWallet, transaction] = await prisma.$transaction([
            prisma.wallet.update({
                where: { userId },
                data: { balance: newBalance },
            }),
            prisma.walletAccount.upsert({
                where: { userId },
                update: { balance: newBalance },
                create: { userId, balance: newBalance },
            }),
            prisma.transaction.create({
                data: {
                    userId,
                    type,
                    amount,
                    balanceBefore: wallet.balance,
                    balanceAfter: newBalance,
                    status: "COMPLETED",
                    description,
                    completedAt: new Date(),
                },
            }),
        ]);

        return { wallet: updatedWallet, transaction };
    }

    /**
     * Cộng tiền vào ví (dùng cho WIN, REFUND)
     */
    async addBalance(userId: string, amount: number, type: "WIN" | "REFUND", description?: string) {
        const wallet = await this.getOrCreateWallet(userId);
        const newBalance = wallet.balance + amount;

        const [updatedWallet, transaction] = await prisma.$transaction([
            prisma.wallet.update({
                where: { userId },
                data: { balance: newBalance },
            }),
            prisma.walletAccount.upsert({
                where: { userId },
                update: { balance: newBalance },
                create: { userId, balance: newBalance },
            }),
            prisma.transaction.create({
                data: {
                    userId,
                    type,
                    amount,
                    balanceBefore: wallet.balance,
                    balanceAfter: newBalance,
                    status: "COMPLETED",
                    description,
                    completedAt: new Date(),
                },
            }),
        ]);

        return { wallet: updatedWallet, transaction };
    }

    /**
     * Lấy lịch sử giao dịch
     */
    async getTransactionHistory(userId: string, limit: number = 50) {
        return await prisma.transaction.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: limit,
        });
    }

    /**
     * Lấy các giao dịch PENDING để check
     */
    async getPendingTransactions(limit: number = 100) {
        return await prisma.transaction.findMany({
            where: {
                status: "PENDING",
                type: "DEPOSIT",
            },
            orderBy: { createdAt: "asc" },
            take: limit,
        });
    }

    /**
     * Cancel giao dịch
     */
    async cancelTransaction(transactionId: string) {
        return await prisma.transaction.update({
            where: { id: transactionId },
            data: {
                status: "CANCELLED",
                completedAt: new Date(),
            },
        });
    }
}

export const walletService = new WalletService();
