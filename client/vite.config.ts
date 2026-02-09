import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    build: {
        sourcemap: false, // Hide source code in production
    },
    server: {
        port: 5173,
        host: true,
        proxy: {
            "/api": "http://127.0.0.1:9001",
            "/auth": "http://127.0.0.1:9001",
            "/leaderboard": "http://127.0.0.1:9001",
            "/upload": "http://127.0.0.1:9001",
            "/uploads": "http://127.0.0.1:9001",
            "/socket.io": {
                target: "http://127.0.0.1:9001",
                ws: true
            }
        }
    }
});
