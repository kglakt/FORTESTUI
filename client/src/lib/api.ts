import { readAuth, writeAuth, clearAuth, type AuthUser } from "./auth";

const BASE = import.meta.env.VITE_SERVER_URL || "";

async function json<T>(res: Response): Promise<T> {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        console.error("API Error:", res.status, res.statusText, data);
        throw { ...data, status: res.status };
    }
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
        try {
            const rotated = await refreshTokens(a.refreshToken);
            const next = { ...a, accessToken: rotated.accessToken, refreshToken: rotated.refreshToken };
            writeAuth(next);
            return next.accessToken;
        } catch {
            clearAuth();
            throw { status: 401, error: "unauthorized" };
        }
    }
}

export async function setupAdmin(token: string, adminKey: string) {
    const res = await fetch(`${BASE}/auth/setup-admin`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ adminKey })
    });
    return json<{ success: true }>(res);
}

export async function getAdminUsers(token: string, page = 1, search = "") {
    const res = await fetch(`${BASE}/api/admin/users?page=${page}&search=${search}`, {
        headers: { authorization: `Bearer ${token}` }
    });
    return json<{ data: any[], meta: any }>(res);
}

export async function banUser(token: string, userId: string, banned: boolean) {
    const res = await fetch(`${BASE}/api/admin/users/${userId}/ban`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ banned })
    });
    return json<{ success: true }>(res);
}

export async function getAdminRooms(token: string) {
    const res = await fetch(`${BASE}/api/admin/rooms`, {
        headers: { authorization: `Bearer ${token}` }
    });
    return json<{ data: any[] }>(res);
}

export async function closeRoom(token: string, roomCode: string) {
    const res = await fetch(`${BASE}/api/admin/rooms/${roomCode}/close`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}` }
    });
    return json<{ success: true }>(res);
}

export const api = {
    async get<T>(path: string): Promise<T> {
        const token = await ensureFreshAccessToken();
        const res = await fetch(`${BASE}${path}`, {
            headers: { authorization: `Bearer ${token}` }
        });
        return json<T>(res);
    },
    async post<T>(path: string, body: unknown): Promise<T> {
        const token = await ensureFreshAccessToken();
        const res = await fetch(`${BASE}${path}`, {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
            body: JSON.stringify(body)
        });
        return json<T>(res);
    }
};
