import dotenv from "dotenv";
dotenv.config();

function req(name: string): string {
    const v = process.env[name];
    if (!v) throw new Error(`Missing env: ${name}`);
    return v;
}

export const env = {
    NODE_ENV: process.env.NODE_ENV ?? "development",
    PORT: Number(process.env.PORT ?? "9001"),
    CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",

    DATABASE_URL: req("DATABASE_URL"),

    ADMIN_KEY: process.env.ADMIN_KEY ?? "HUNGDMS",

    JWT_ACCESS_SECRET: req("JWT_ACCESS_SECRET"),
    JWT_REFRESH_SECRET: req("JWT_REFRESH_SECRET"),

    ACCESS_TOKEN_TTL_MINUTES: Number(process.env.ACCESS_TOKEN_TTL_MINUTES ?? "15"),
    REFRESH_TOKEN_TTL_DAYS: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? "7"),

    CHAT_COOLDOWN_MS: Number(process.env.CHAT_COOLDOWN_MS ?? "1200")
};
