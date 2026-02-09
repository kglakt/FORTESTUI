import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "./App";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Lobby from "./pages/Lobby";
import TicketSelect from "./pages/TicketSelect";
import Gameplay from "./pages/Gameplay";
import { WalletPage } from "./pages/Wallet";
import AdminLayout from "./pages/admin/AdminLayout";
import UserManagement from "./pages/admin/UserManagement";
import RoomManagement from "./pages/admin/RoomManagement";

// Bầu Cua - Isolated game module
import { BauCuaLobby, BauCuaRoom } from "./pages/baucua";
import Bowl3DDemo from "./pages/baucua/Bowl3DDemo";

export const router = createBrowserRouter([
    {
        path: "/", element: <App />, children: [
            { path: "/", element: <Lobby /> },
            { path: "/login", element: <Login /> },
            { path: "/register", element: <Register /> },
            { path: "/tickets", element: <TicketSelect /> },
            { path: "/game", element: <Gameplay /> },
            { path: "/wallet", element: <WalletPage /> },

            // Bầu Cua Routes (Isolated)
            { path: "/baucua", element: <BauCuaLobby /> },
            { path: "/baucua/room", element: <BauCuaRoom /> },
            { path: "/baucua/demo3d", element: <Bowl3DDemo /> },

            // Admin Routes
            {
                path: "/admin",
                element: <AdminLayout />,
                children: [
                    { index: true, element: <Navigate to="users" replace /> },
                    { path: "users", element: <UserManagement /> },
                    { path: "rooms", element: <RoomManagement /> }
                ]
            }
        ]
    }
], {
    future: {
        v7_relativeSplatPath: true,
        v7_fetcherPersist: true,
        v7_normalizeFormMethod: true,
        v7_partialHydration: true,
        v7_skipActionErrorRevalidation: true,
    }
});
