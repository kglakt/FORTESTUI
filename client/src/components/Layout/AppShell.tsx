import React from 'react';
import { cn } from '../ui/card';
import { AntigravityMouseField } from '../Antigravity';

export function AppShell({ children, className }: { children: React.ReactNode, className?: string }) {
    return (
        <div className="min-h-screen bg-transparent flex flex-col font-sans text-neutral-900 relative">
            <AntigravityMouseField />
            <div className={cn("flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12 relative z-10", className)}>
                {children}
            </div>
        </div>
    );
}
