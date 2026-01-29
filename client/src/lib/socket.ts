import { io, type Socket } from "socket.io-client";
import { readAuth, writeAuth, clearAuth } from "./auth";
import { ensureFreshAccessToken } from "./api";

const BASE = import.meta.env.VITE_SERVER_URL ?? undefined;

let socket: Socket | null = null;
let connectingPromise: Promise<Socket> | null = null;

export async function getSocket(): Promise<Socket> {
    if (socket?.connected) return socket;

    // Return existing promise if we are currently connecting
    if (connectingPromise) return connectingPromise;

    connectingPromise = (async () => {
        try {
            const a = readAuth();
            if (!a) throw new Error("unauthorized");

            const token = await ensureFreshAccessToken();

            // If socket exists but disconnected, we could try to reuse, but creating fresh is often safer
            // to update auth token.
            if (socket) {
                socket.disconnect();
                socket = null;
            }

            const s = io(BASE, {
                transports: ["websocket"],
                auth: { token }
            });

            // Set global immediately
            socket = s;

            s.on("connect_error", async (err) => {
                if (String(err?.message || "").includes("unauthorized")) {
                    const auth = readAuth();
                    if (!auth) return;
                    try {
                        const newToken = await ensureFreshAccessToken();
                        // reconnect with new token
                        s.disconnect();
                        // Recursive call might be dangerous if loop, but user interaction limits it?
                        // Better to update auth and connect
                        s.auth = { token: newToken };
                        s.connect();
                    } catch (e) {
                        console.error("Token refresh failed", e);
                        clearAuth();
                        window.location.href = "/login";
                    }
                }
            });

            // persist latest roomCode if server sends room_state
            s.on("room_state", (state: any) => {
                const auth = readAuth();
                if (!auth) return;
                if (state?.room?.code) {
                    writeAuth({ ...auth, roomCode: state.room.code });
                }
            });

            s.on("force_disconnect", (reason: any) => {
                // IMPORTANT: Ignore if this socket is no longer the active one
                // This prevents race conditions where a stale socket (being replaced) triggers redirect
                if (socket !== s) return;

                // Clear auth and reload to login
                const msg = reason?.reason || "Bạn đã bị buộc thoát";
                import("react-hot-toast").then(t => t.default.error(msg));
                import("./auth").then(a => {
                    a.clearAuth();
                    window.location.href = "/login";
                });
            });

            return s;
        } catch (e: any) {
            console.error("Socket connection failed", e);
            // If auth failed (401), kick to login
            if (String(e).includes("unauthorized") || e?.error === "unauthorized" || e?.status === 401) {
                console.warn("Auth failed, redirecting to login...");
                clearAuth();
                window.location.href = "/login";
            }
            throw e;
        } finally {
            connectingPromise = null;
        }
    })();

    return connectingPromise;
}

export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}
