export type AuthUser = {
    id: string;
    username: string;
    displayName: string | null;
    avatar: string | null;
    role?: string; // USER or ADMIN
};

const LS_KEY = "loto_kido_auth";

export type StoredAuth = {
    user: AuthUser;
    accessToken: string;
    refreshToken: string;
    roomCode?: string;
};

export function readAuth(): StoredAuth | null {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as StoredAuth;
    } catch {
        return null;
    }
}

export function writeAuth(auth: StoredAuth) {
    localStorage.setItem(LS_KEY, JSON.stringify(auth));
}

export function clearAuth() {
    localStorage.removeItem(LS_KEY);
}

export function setRoomCode(roomCode: string | null) {
    const a = readAuth();
    if (!a) return;
    const next: StoredAuth = { ...a };
    if (roomCode) next.roomCode = roomCode;
    else delete next.roomCode;
    writeAuth(next);
}
