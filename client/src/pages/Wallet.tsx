import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { clearAuth, readAuth } from "../lib/auth";
import { api } from "../lib/api";

interface WalletData {
    balance: number;
}

interface Transaction {
    id: string;
    type: string;
    amount: number;
    status: string;
    description: string;
    balanceBefore: number;
    balanceAfter: number;
    createdAt: string;
    completedAt?: string;
    orderId?: string;
}

interface DepositResponse {
    success: boolean;
    orderId: string;
    requestId: string;
    amount: number;
    status: string;
    createdAt: string;
    momo: {
        qrCodeUrl: string;
        payUrl: string;
        deeplink: string;
        applink: string;
    };
}

export function WalletPage() {
    const navigate = useNavigate();
    const [auth, setAuth] = useState(readAuth());
    const authToken = auth?.accessToken || "";
    const [balance, setBalance] = useState<number>(0);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [depositAmount, setDepositAmount] = useState("");
    const [qrData, setQrData] = useState<DepositResponse | null>(null);
    const [checkingTransaction, setCheckingTransaction] = useState(false);

    // Redirect to login if not authenticated
    useEffect(() => {
        if (!auth) {
            navigate("/login");
        }
    }, [auth, navigate]);

    // Load wallet data
    useEffect(() => {
        if (authToken) {
            loadWalletData();
        }
    }, [authToken]);

    const loadWalletData = async () => {
        try {
            setLoading(true);
            const [balanceRes, transactionsRes] = await Promise.all([
                api.get<{ balance: number }>("/api/wallet/balance"),
                api.get<{ transactions: Transaction[] }>("/api/wallet/transactions?limit=20"),
            ]);

            setBalance(Number.isFinite(balanceRes.balance) ? balanceRes.balance : 0);
            setTransactions(Array.isArray(transactionsRes.transactions) ? transactionsRes.transactions : []);
        } catch (error: unknown) {
            console.error("Failed to load wallet data:", error);
            const err = error as { status?: number; error?: string };
            if (err?.status === 401 || err?.error === "unauthorized") {
                clearAuth();
                setAuth(null);
                navigate("/login");
            }
        } finally {
            setLoading(false);
        }
    };

    // Tạo QR nạp tiền
    const handleCreateDeposit = async () => {
        const amount = parseInt(depositAmount);
        if (!amount || amount < 10000) {
            alert("Số tiền tối thiểu là 10,000 VNĐ");
            return;
        }

        if (amount > 50000000) {
            alert("Số tiền tối đa là 50,000,000 VNĐ");
            return;
        }

        try {
            const response = await api.post<DepositResponse>("/api/wallet/topup/momo/create", {
                amount,
            });

            setQrData(response);
            // Bắt đầu check transaction định kỳ
            startCheckingTransaction(response.orderId);
        } catch (error: any) {
            const message = error?.error || error?.message || "Không xác định";
            alert("Lỗi tạo QR: " + message);
        }
    };

    // Check transaction status định kỳ
    const startCheckingTransaction = (orderId: string) => {
        setCheckingTransaction(true);

        const intervalId = setInterval(async () => {
            try {
                const response = await api.post<{ order: Transaction }>(`/api/wallet/topup/momo/query/${orderId}`, {});
                const order = response.order;

                if (order.status === "SUCCEEDED") {
                    clearInterval(intervalId);
                    setCheckingTransaction(false);
                    setQrData(null);
                    setDepositAmount("");
                    loadWalletData();
                    alert(`✅ Nạp tiền thành công! +${formatCurrency(order.amount)}`);
                } else if (order.status === "FAILED" || order.status === "CANCELLED" || order.status === "EXPIRED") {
                    clearInterval(intervalId);
                    setCheckingTransaction(false);
                    alert(`❌ Giao dịch ${order.status === "FAILED" ? "thất bại" : "đã hủy"}`);
                }
            } catch (error) {
                console.error("Error checking transaction:", error);
            }
        }, 8000); // Check mỗi 8 giây

        // Dừng sau 30 phút
        setTimeout(() => {
            clearInterval(intervalId);
            setCheckingTransaction(false);
        }, 30 * 60 * 1000);
    };

    const formatCurrency = (amount?: number) => {
        const safeAmount = Number.isFinite(amount) ? (amount as number) : 0;
        return safeAmount.toLocaleString("vi-VN") + " ₫";
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleString("vi-VN");
    };

    const getStatusBadge = (status: string) => {
        const styles = {
            COMPLETED: "bg-green-500",
            SUCCEEDED: "bg-green-500",
            PENDING: "bg-yellow-500",
            AUTHORIZED: "bg-yellow-500",
            FAILED: "bg-red-500",
            CANCELLED: "bg-gray-500",
            EXPIRED: "bg-gray-500",
        };
        return (
            <span className={`px-2 py-1 rounded text-xs text-white ${styles[status as keyof typeof styles] || "bg-gray-500"}`}>
                {status}
            </span>
        );
    };

    const getTypeIcon = (type: string) => {
        const icons = {
            DEPOSIT: "💰",
            WITHDRAW: "💸",
            BET: "🎲",
            WIN: "🎉",
            REFUND: "↩️",
        };
        return icons[type as keyof typeof icons] || "📝";
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-xl">Đang tải...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 mb-6">
                    <h1 className="text-3xl font-bold text-white mb-4">💰 Ví Của Tôi</h1>
                    <div className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg p-6 text-center">
                        <div className="text-sm text-white/80 mb-2">Số dư hiện tại</div>
                        <div className="text-4xl font-bold text-white">{formatCurrency(balance)}</div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Nạp tiền */}
                    <div className="bg-white/10 backdrop-blur-md rounded-xl p-6">
                        <h2 className="text-2xl font-bold text-white mb-4">💳 Nạp Tiền MoMo</h2>

                        {!qrData ? (
                            <div>
                                <div className="mb-4">
                                    <label className="block text-white mb-2">Số tiền muốn nạp:</label>
                                    <input
                                        type="number"
                                        value={depositAmount}
                                        onChange={(e) => setDepositAmount(e.target.value)}
                                        placeholder="Nhập số tiền (VNĐ)"
                                        className="w-full px-4 py-3 rounded-lg bg-white/20 text-white placeholder-white/50 border border-white/30"
                                        min="10000"
                                        max="50000000"
                                        step="10000"
                                    />
                                </div>

                                {/* Quick select buttons */}
                                <div className="grid grid-cols-3 gap-2 mb-4">
                                    {[50000, 100000, 200000, 500000, 1000000, 2000000].map((amount) => (
                                        <button
                                            key={amount}
                                            onClick={() => setDepositAmount(amount.toString())}
                                            className="py-2 px-3 bg-white/20 hover:bg-white/30 rounded-lg text-white text-sm transition"
                                        >
                                            {(amount / 1000).toLocaleString()}K
                                        </button>
                                    ))}
                                </div>

                                <button
                                    onClick={handleCreateDeposit}
                                    className="w-full py-3 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 rounded-lg text-white font-bold text-lg transition"
                                >
                                    Tạo QR Nạp Tiền
                                </button>

                                <div className="mt-4 text-sm text-white/60">
                                    <p>• Số tiền tối thiểu: 10,000 VNĐ</p>
                                    <p>• Số tiền tối đa: 50,000,000 VNĐ</p>
                                    <p>• QR code có hiệu lực trong 30 phút</p>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center">
                                <div className="mb-4">
                                    <div className="text-white/80 mb-2">Số tiền:</div>
                                    <div className="text-2xl font-bold text-yellow-400">{formatCurrency(qrData.amount)}</div>
                                </div>

                                {/* QR Code */}
                                <div className="bg-white p-4 rounded-lg mb-4 inline-block">
                                    <img src={qrData.momo.qrCodeUrl} alt="MoMo QR Code" className="w-64 h-64" />
                                </div>

                                <div className="space-y-2 mb-4">
                                    <p className="text-white">
                                        {checkingTransaction ? "🔄 Đang chờ thanh toán..." : "Quét mã QR để thanh toán"}
                                    </p>
                                    <a
                                        href={qrData.momo.payUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="block w-full py-2 bg-pink-600 hover:bg-pink-700 rounded-lg text-white"
                                    >
                                        Mở ứng dụng MoMo
                                    </a>
                                </div>

                                <button
                                    onClick={() => {
                                        setQrData(null);
                                        setCheckingTransaction(false);
                                    }}
                                    className="text-white/60 hover:text-white underline"
                                >
                                    Hủy
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Lịch sử giao dịch */}
                    <div className="bg-white/10 backdrop-blur-md rounded-xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-2xl font-bold text-white">📜 Lịch Sử Giao Dịch</h2>
                            <button onClick={loadWalletData} className="text-white/60 hover:text-white">
                                🔄 Làm mới
                            </button>
                        </div>

                        <div className="space-y-3 max-h-[600px] overflow-y-auto">
                            {transactions.length === 0 ? (
                                <div className="text-center text-white/60 py-8">Chưa có giao dịch nào</div>
                            ) : (
                                transactions.map((tx) => (
                                    <div key={tx.id} className="bg-white/10 rounded-lg p-4">
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-2xl">{getTypeIcon(tx.type)}</span>
                                                <div>
                                                    <div className="text-white font-semibold">{tx.description || tx.type}</div>
                                                    <div className="text-xs text-white/60">{formatDate(tx.createdAt)}</div>
                                                </div>
                                            </div>
                                            {getStatusBadge(tx.status)}
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <div className="text-sm text-white/60">
                                                Số dư: {formatCurrency(tx.balanceBefore)} → {formatCurrency(tx.balanceAfter)}
                                            </div>
                                            <div
                                                className={`text-lg font-bold ${tx.type === "DEPOSIT" || tx.type === "WIN" || tx.type === "REFUND"
                                                    ? "text-green-400"
                                                    : "text-red-400"
                                                    }`}
                                            >
                                                {tx.type === "DEPOSIT" || tx.type === "WIN" || tx.type === "REFUND" ? "+" : "-"}
                                                {formatCurrency(tx.amount)}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
