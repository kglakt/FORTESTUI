/**
 * DMS Lô Tô - Client
 * © 2026 anh Ba Hưng. All rights reserved.
 */
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import "./index.css";
import { router } from "./router";
import { BackgroundProvider } from "./components/Background";

// === Easter Egg: Console branding ===
if (typeof window !== "undefined") {
    console.log(
        "%c\n" +
        " ██████╗  █████╗    ██╗  ██╗██╗   ██╗███╗   ██╗ ██████╗ \n" +
        " ██╔═══██╗██╔══██╗   ██║  ██║██║   ██║████╗  ██║██╔════╝ \n" +
        " ██████╔╝███████║   ███████║██║   ██║██╔██╗ ██║██║  ███╗\n" +
        " ██╔═══██╗██╔══██║   ██╔══██║██║   ██║██║╚██╗██║██║   ██║\n" +
        " ██████╔╝██║  ██║   ██║  ██║╚██████╔╝██║ ╚████║╚██████╔╝\n" +
        " ╚═════╝ ╚═╝  ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═══╝ ╚═════╝ \n",
        "color: #dc2626; font-size: 10px; font-family: monospace; font-weight: bold;"
    );
    console.log(
        "%c © 2026 anh Ba Hưng — DMS Lô Tô ",
        "background: linear-gradient(90deg, #dc2626, #f59e0b); color: white; font-size: 14px; font-weight: bold; padding: 8px 16px; border-radius: 6px; margin: 4px 0;"
    );
    console.log(
        "%c🎲 Chào mừng bạn đến với DMS Lô Tô! Chúc bạn may mắn! 🌟",
        "color: #f59e0b; font-size: 12px; font-weight: bold;"
    );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <BackgroundProvider>
            <RouterProvider router={router} />
            <Toaster position="top-right" />
        </BackgroundProvider>
    </React.StrictMode>
);
