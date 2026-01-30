import { readAuth, writeAuth, type AuthUser } from "./auth";

const BASE = import.meta.env.VITE_SERVER_URL || "";

async function json<T>(res: Response): Promise<T> {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw { ...data, status: res.status };
    return data as T;
}

export async function register(body: { username: string; password: string; displayName?: string; avatar?: string }) {
    const res = await fetch(`${BASE}/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
    });
    return json<{ user: AuthUser; accessToken: string; refreshToken: string }>(res);
}

export async function login(body: { username: string; password: string }) {
    const res = await fetch(`${BASE}/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
    });
    return json<{ user: AuthUser; accessToken: string; refreshToken: string }>(res);
}

export async function refreshTokens(refreshToken: string) {
    const res = await fetch(`${BASE}/auth/refresh`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refreshToken })
    });
    return json<{ accessToken: string; refreshToken: string }>(res);
}

export async function me(accessToken: string) {
    const res = await fetch(`${BASE}/auth/me`, {
        headers: { authorization: `Bearer ${accessToken}` }
    });
    return json<{ user: AuthUser }>(res);
}

export async function getLeaderboard(period: "weekly" | "monthly") {
    const a = readAuth();
    if (!a) throw { error: "unauthorized" };

    const res = await fetch(`${BASE}/leaderboard/?period=${period}`, {
        headers: { authorization: `Bearer ${a.accessToken}` }
    });
    return json<{
        period: string;
        start: string;
        end: string;
        top: Array<{ userId: string; count: number; user: AuthUser | null }>;
    }>(res);
}

export async function uploadImage(base64Image: string) {
    // Remove trailing slash to avoid 405 Method Not Allowed if Nginx tries to serve as directory
    const res = await fetch(`${BASE}/upload`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: base64Image })
    });
    return json<{ url: string }>(res);
}

export async function ensureFreshAccessToken(): Promise<string> {
    const a = readAuth();
    if (!a) throw { error: "unauthorized" };

    try {
        await me(a.accessToken);
        return a.accessToken;
    } catch {
        const rotated = await refreshTokens(a.refreshToken);
        const next = { ...a, accessToken: rotated.accessToken, refreshToken: rotated.refreshToken };
        writeAuth(next);
        return next.accessToken;
    }
}
