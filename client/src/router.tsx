import { createBrowserRouter } from "react-router-dom";
import App from "./App";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Lobby from "./pages/Lobby";
import TicketSelect from "./pages/TicketSelect";
import Gameplay from "./pages/Gameplay";

export const router = createBrowserRouter([
    {
        path: "/", element: <App />, children: [
            { path: "/", element: <Lobby /> },
            { path: "/login", element: <Login /> },
            { path: "/register", element: <Register /> },
            { path: "/tickets", element: <TicketSelect /> },
            { path: "/game", element: <Gameplay /> }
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
