import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Robust .env loading: try CWD first, then fallback to server root
const __env_dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__env_dirname, "..");

// Try loading from CWD (normal case)
const result = dotenv.config();
if (result.error) {
    // Fallback: load from server root directory (when PM2 CWD is wrong)
    console.warn("[ENV] .env not found in CWD, trying server root:", serverRoot);
    dotenv.config({ path: path.join(serverRoot, ".env") });
}
console.log("[ENV] Loaded from:", result.error ? serverRoot : process.cwd());

const NODE_ENV = process.env.NODE_ENV ?? "development";
const IS_PROD = NODE_ENV === "production";

function req(name: string, defaultVal?: string): string {
    const v = process.env[name] ?? defaultVal;
    if (v === undefined || v === null) {
        throw new Error(`Missing environment variable: ${name}`);
    }
    return v;
}

function reqSecret(name: string, defaultVal?: string): string {
    const v = process.env[name] ?? defaultVal;
    if (!v) throw new Error(`Missing environment variable: ${name}`);
    if (IS_PROD && defaultVal && v === defaultVal) {
        throw new Error(`Insecure default used for ${name} in production`);
    }
    return v;
}

export const env = {
    NODE_ENV,
    PORT: Number(process.env.PORT ?? "9001"),
    CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",

    // Provide defaults so it doesn't crash on start
    DATABASE_URL: req("DATABASE_URL", "file:./dev.db"),

    // SECURE: Force user to set ADMIN_KEY
    ADMIN_KEY: req("ADMIN_KEY"),

    JWT_ACCESS_SECRET: req("JWT_ACCESS_SECRET", "kido-loto-secret-access"),
    JWT_REFRESH_SECRET: req("JWT_REFRESH_SECRET", "kido-loto-secret-refresh"),

    ACCESS_TOKEN_TTL_MINUTES: Number(process.env.ACCESS_TOKEN_TTL_MINUTES ?? "15"),
    REFRESH_TOKEN_TTL_DAYS: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? "7"),

    SEED_ADMIN: process.env.SEED_ADMIN === "true",

    CHAT_COOLDOWN_MS: Number(process.env.CHAT_COOLDOWN_MS ?? "1200"),

    MOMO_PARTNER_CODE: req("MOMO_PARTNER_CODE", ""),
    MOMO_ACCESS_KEY: req("MOMO_ACCESS_KEY", ""),
    MOMO_SECRET_KEY: req("MOMO_SECRET_KEY", ""),
    MOMO_PUBLIC_KEY: process.env.MOMO_PUBLIC_KEY ?? "",
    MOMO_BASE_URL: req("MOMO_BASE_URL", process.env.MOMO_ENDPOINT ?? "https://test-payment.momo.vn"),
    MOMO_REDIRECT_URL: req("MOMO_REDIRECT_URL", ""),
    MOMO_IPN_URL: req("MOMO_IPN_URL", ""),
    MOMO_REQUEST_TIMEOUT_MS: Number(process.env.MOMO_REQUEST_TIMEOUT_MS ?? "30000"),
    MOMO_ALLOWED_SOURCE_IPS: process.env.MOMO_ALLOWED_SOURCE_IPS ?? "",

    PAYMENT_RECONCILE_CRON: process.env.PAYMENT_RECONCILE_CRON ?? "*/2 * * * *",
    TOPUP_MIN_AMOUNT: Number(process.env.TOPUP_MIN_AMOUNT ?? "10000"),
    TOPUP_MAX_AMOUNT: Number(process.env.TOPUP_MAX_AMOUNT ?? "50000000")
};
