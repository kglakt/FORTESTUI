import { PrismaClient } from "../../node_modules/.prisma/client";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Ensure .env is loaded from the current working directory or explicit path
// This is critical when PrismaClient is instantiated before other env loading mechanisms
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Try to load .env from project root (server/)
dotenv.config({ path: path.join(__dirname, "../.env") });

const url = process.env.DATABASE_URL;

if (!url) {
    console.warn("⚠️  WARNING: DATABASE_URL is not set in process.env when initializing PrismaClient.");
    console.warn("    Prisma will try to use the value from schema.prisma or default.");
} else {
    console.log("✅ PrismaClient initializing with DATABASE_URL:", url);
}

export const prisma = new PrismaClient({
    datasources: {
        db: {
            url: url,
        },
    },
}) as any;
