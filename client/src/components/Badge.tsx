import React from 'react';
import { cn } from './ui/card';

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: "default" | "success" | "warning" | "error" | "outline";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
    let variantClasses = "";
    switch (variant) {
        case "success": variantClasses = "bg-green-100 text-green-700 border-green-200"; break;
        case "warning": variantClasses = "bg-yellow-100 text-yellow-800 border-yellow-200"; break;
        case "error": variantClasses = "bg-red-100 text-red-700 border-red-200"; break;
        case "outline": variantClasses = "border-neutral-200 text-neutral-600"; break;
        default: variantClasses = "bg-neutral-100 text-neutral-900 border-neutral-200"; break;
    }

    return (
        <div
            className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                variantClasses,
                className
            )}
            {...props}
        />
    );
}
