import { Outlet, useLocation } from "react-router-dom";
import { AntigravityMouseField } from "./components/Antigravity";
import { LobbyBackgroundProvider } from "./components/Lobby/BackgroundContext";

export default function App() {
    const loc = useLocation();

    // Antigravity Field Logic
    // Enabled on: Lobby (/), TicketSelect (/tickets), Login (/login), Register (/register)
    // NOW ENABLED on: Gameplay (/game) as well, per user request for consistency
    const isGameplay = false; // Forced enabled everywhere now

    return (
        <LobbyBackgroundProvider>
            <div className="min-h-screen relative flex flex-col text-neutral-900 font-sans">
                <AntigravityMouseField enabled={!isGameplay} />

                <main className="relative z-10 flex-1 flex flex-col pointer-events-none">
                    {/* 
                       Pointer events restored on children via CSS or default behavior of non-overlay?
                       Actually the AntigravityMouseField is z-0 fixed. Main is z-0 relative.
                       HTML default is static.
                       Antigravity is "fixed inset-0 z-0".
                       Main should be z-10 or just relative to stack properly?
                       The Antigravity component has "pointer-events-none" on itself.
                       So UI interaction passes through to main.
                       Main should allow interaction.
                    */}
                    <div className="pointer-events-auto flex-1 flex flex-col">
                        <Outlet />
                    </div>
                </main>
            </div>
        </LobbyBackgroundProvider>
    );
}
