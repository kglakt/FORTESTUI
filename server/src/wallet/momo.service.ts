import crypto from "crypto";
import axios from "axios";

/**
 * MoMo Payment Service
 * Tích hợp MoMo Business API để tạo QR thanh toán và kiểm tra giao dịch
 */

interface MoMoConfig {
    partnerCode: string;
    accessKey: string;
    secretKey: string;
    endpoint: string;
    ipnUrl: string;
    redirectUrl: string;
    requestTimeoutMs?: number;
}

interface CreateQRPaymentParams {
    orderId: string;
    amount: number;
    orderInfo: string;
    requestId: string;
    extraData?: string;
}

interface MoMoPaymentResponse {
    partnerCode: string;
    orderId: string;
    requestId: string;
    amount: number;
    responseTime: number;
    message: string;
    resultCode: number;
    payUrl: string;
    deeplink: string;
    qrCodeUrl: string;
    applink: string;
}

interface QueryTransactionParams {
    orderId: string;
    requestId: string;
}

interface MoMoQueryResponse {
    partnerCode: string;
    orderId: string;
    requestId: string;
    extraData: string;
    amount: number;
    transId: number;
    payType: string;
    resultCode: number;
    refundTrans: any[];
    message: string;
    responseTime: number;
}

export class MoMoService {
    private config: MoMoConfig;

    constructor(config: MoMoConfig) {
        this.config = config;
    }

    /**
     * Tạo chữ ký HMAC SHA256 cho request
     */
    private createSignature(rawSignature: string): string {
        return crypto
            .createHmac("sha256", this.config.secretKey)
            .update(rawSignature)
            .digest("hex");
    }

    private async requestWithRetry<T>(url: string, body: unknown): Promise<T> {
        const maxAttempts = 3;
        let lastError: any;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                const response = await axios.post<T>(url, body, {
                    headers: { "Content-Type": "application/json" },
                    timeout: this.config.requestTimeoutMs ?? 30000,
                });
                return response.data;
            } catch (error: any) {
                lastError = error;
                const status = error.response?.status;
                const shouldRetry = !status || status >= 500;
                if (!shouldRetry || attempt === maxAttempts) {
                    break;
                }
                const backoffMs = 300 * attempt * attempt;
                await new Promise((resolve) => setTimeout(resolve, backoffMs));
            }
        }

        throw lastError;
    }

    /**
     * Tạo QR code thanh toán MoMo
     * @param params - Thông tin thanh toán
     * @returns Promise<MoMoPaymentResponse>
     */
    async createQRPayment(params: CreateQRPaymentParams): Promise<MoMoPaymentResponse> {
        const {
            orderId,
            amount,
            orderInfo,
            requestId,
            extraData = "",
        } = params;

        // Tạo raw signature theo thứ tự ABC
        const rawSignature = [
            `accessKey=${this.config.accessKey}`,
            `amount=${amount}`,
            `extraData=${extraData}`,
            `ipnUrl=${this.config.ipnUrl}`,
            `orderId=${orderId}`,
            `orderInfo=${orderInfo}`,
            `partnerCode=${this.config.partnerCode}`,
            `redirectUrl=${this.config.redirectUrl}`,
            `requestId=${requestId}`,
            `requestType=captureWallet`,
        ].join("&");

        const signature = this.createSignature(rawSignature);

        const requestBody = {
            partnerCode: this.config.partnerCode,
            partnerName: "Kido Lô Tô",
            storeId: this.config.partnerCode,
            requestId,
            amount,
            orderId,
            orderInfo,
            redirectUrl: this.config.redirectUrl,
            ipnUrl: this.config.ipnUrl,
            lang: "vi",
            requestType: "captureWallet",
            autoCapture: true,
            extraData,
            signature,
        };

        try {
            const data = await this.requestWithRetry<MoMoPaymentResponse>(
                `${this.config.endpoint}/v2/gateway/api/create`,
                requestBody
            );

            if (data.resultCode !== 0) {
                throw new Error(`MoMo Error: ${data.message} (Code: ${data.resultCode})`);
            }

            return data;
        } catch (error: any) {
            const data = error.response?.data;
            const message = typeof data?.message === "string" ? data.message : error.message;
            const code = typeof data?.resultCode === "number" ? data.resultCode : null;

            console.error("MoMo createQRPayment error:", data || error.message);
            throw new Error(
                `Failed to create MoMo payment: ${message}${code !== null ? ` (Code: ${code})` : ""}`
            );
        }
    }

    /**
     * Kiểm tra trạng thái giao dịch
     * @param params - orderId và requestId
     * @returns Promise<MoMoQueryResponse>
     */
    async queryTransaction(params: QueryTransactionParams): Promise<MoMoQueryResponse> {
        const { orderId, requestId } = params;

        // Tạo raw signature theo thứ tự ABC
        const rawSignature = [
            `accessKey=${this.config.accessKey}`,
            `orderId=${orderId}`,
            `partnerCode=${this.config.partnerCode}`,
            `requestId=${requestId}`,
        ].join("&");

        const signature = this.createSignature(rawSignature);

        const requestBody = {
            partnerCode: this.config.partnerCode,
            requestId,
            orderId,
            lang: "vi",
            signature,
        };

        try {
            return await this.requestWithRetry<MoMoQueryResponse>(
                `${this.config.endpoint}/v2/gateway/api/query`,
                requestBody
            );
        } catch (error: any) {
            console.error("MoMo queryTransaction error:", error.response?.data || error.message);
            throw new Error(`Failed to query MoMo transaction: ${error.message}`);
        }
    }

    /**
     * Xác thực IPN (Instant Payment Notification) từ MoMo
     * @param ipnData - Dữ liệu từ MoMo callback
     * @returns boolean
     */
    verifyIPN(ipnData: any): boolean {
        const {
            partnerCode,
            orderId,
            requestId,
            amount,
            orderInfo,
            orderType,
            transId,
            resultCode,
            message,
            payType,
            responseTime,
            extraData,
            signature,
        } = ipnData;

        // Tạo raw signature để verify
        const rawSignature = [
            `accessKey=${this.config.accessKey}`,
            `amount=${amount}`,
            `extraData=${extraData}`,
            `message=${message}`,
            `orderId=${orderId}`,
            `orderInfo=${orderInfo}`,
            `orderType=${orderType}`,
            `partnerCode=${partnerCode}`,
            `payType=${payType}`,
            `requestId=${requestId}`,
            `responseTime=${responseTime}`,
            `resultCode=${resultCode}`,
            `transId=${transId}`,
        ].join("&");

        const expectedSignature = this.createSignature(rawSignature);

        return signature === expectedSignature;
    }

    /**
     * Tạo orderId unique dựa trên userId và timestamp
     */
    static generateOrderId(userId: string): string {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 1000);
        return `ORDER_${userId.slice(0, 8)}_${timestamp}_${random}`;
    }

    /**
     * Tạo requestId unique
     */
    static generateRequestId(userId: string): string {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 1000);
        return `REQ_${userId.slice(0, 8)}_${timestamp}_${random}`;
    }
}

/**
 * Factory function để tạo MoMoService instance
 */
export function createMoMoService(config: MoMoConfig): MoMoService {
    return new MoMoService(config);
}
