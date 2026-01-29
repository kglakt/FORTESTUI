import React from "react";
import { useLobbyBackground } from "./BackgroundContext";
import { TopBar } from "../TopBar";
import { LobbyFooter } from "./LobbyFooter";

export function LobbyLayout({ left, center, right, below }: { left: React.ReactNode, center: React.ReactNode, right: React.ReactNode, below?: React.ReactNode }) {
    const { preset } = useLobbyBackground();

    return (
        <div className={`h-screen w-screen flex flex-col overflow-hidden transition-colors duration-700 ease-in-out ${preset} relative`}>
            {/* Background Particles Layer - Handled Globally by Antigravity in Lobby Mode */}

            {/* Header is global but we ensure it sits on top properly */}
            <div className="shrink-0 z-20 relative">
                <TopBar />
            </div>

            {/* Main Grid: Changed to overflow-y-auto to allow "Below Fold" content */}
            <main className="flex-1 w-full max-w-[1920px] mx-auto p-4 md:p-6 lg:p-8 overflow-y-auto z-10 relative flex flex-col min-h-0 custom-scrollbar">

                {/* Top Section: Fixed height on desktop to keep the "Dashboard" feel, auto on mobile */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-auto lg:h-[65vh] xl:h-[70vh] min-h-[500px] shrink-0 mb-8">

                    {/* Left Column: Info/Changelog */}
                    <aside className="hidden xl:flex col-span-2 flex-col h-full overflow-hidden">
                        <div className="h-full overflow-y-auto custom-scrollbar pr-2">
                            {left}
                        </div>
                    </aside>

                    {/* Center: Main Actions */}
                    <section className="col-span-1 lg:col-span-8 xl:col-span-7 flex flex-col h-full overflow-hidden">
                        {/* Center content is usually small, so center it vertically? Or let it fill? user said "canh theo trục top" */}
                        <div className="h-full overflow-y-auto custom-scrollbar px-2">
                            {center}
                        </div>
                    </section>

                    {/* Right: Status/Leaderboard */}
                    <aside className="hidden lg:flex col-span-4 xl:col-span-3 flex-col h-full gap-4 overflow-hidden">
                        {right}
                    </aside>

                </div>

                {/* Below The Fold Section */}
                {below && (
                    <div className="shrink-0 animate-fade-in-up">
                        {below}
                    </div>
                )}
            </main>

            <LobbyFooter />
        </div>
    );
}
