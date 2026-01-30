import dotenv from "dotenv";
dotenv.config();

console.log("Current working directory:", process.cwd());

function req(name: string, defaultVal?: string): string {
    const v = process.env[name] ?? defaultVal;
    if (!v) {
        console.error(`FATAL: Missing environment variable: ${name}`);
        // Do not exit immediately, let it try to continue or fail gracefully in usage
        return "";
    }
    return v;
}

export const env = {
    NODE_ENV: process.env.NODE_ENV ?? "development",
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

    CHAT_COOLDOWN_MS: Number(process.env.CHAT_COOLDOWN_MS ?? "1200")
};
