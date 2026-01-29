import React from "react";
import { cn } from "../ui/card";

export function LobbyFooter({ className }: { className?: string }) {
    return (
        <footer className={cn(
            "w-full py-4 mt-auto text-center text-xs font-medium border-t shrink-0 transition-colors",
            "bg-white/80 border-neutral-200 text-neutral-500 backdrop-blur-md shadow-sm", // More distinct default
            className
        )}>
            <p className="mb-1 font-bold text-neutral-700">© {new Date().getFullYear()} Anh Ba Hưng. All rights reserved.</p>
            <p className="opacity-80">DMS Lô Tô — Web nhằm mục đích giải trí và học tập.</p>
        </footer>
    );
}
