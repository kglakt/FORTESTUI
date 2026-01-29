import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import "./index.css";
import { router } from "./router";
import { BackgroundProvider } from "./components/Background";

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <BackgroundProvider>
            <RouterProvider router={router} />
            <Toaster position="top-right" />
        </BackgroundProvider>
    </React.StrictMode>
);
