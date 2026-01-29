import * as React from "react"

import { cn } from "./card"

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link" | "primary" | "white";
    size?: "default" | "sm" | "lg" | "icon" | "xl";
    asChild?: boolean;
}

const buttonVariants = (variant: string = "default", size: string = "default") => {
    const base = "inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 active:scale-95";

    // Variants
    let vClass = "";
    switch (variant) {
        case "destructive": vClass = "bg-red-500 text-white shadow-md hover:bg-red-600 hover:shadow-lg"; break;
        case "outline": vClass = "border-2 border-neutral-200 bg-transparent shadow-sm hover:border-neutral-300 hover:bg-neutral-50 text-neutral-900"; break;
        case "secondary": vClass = "bg-neutral-100 text-neutral-900 shadow-sm hover:bg-neutral-200"; break;
        case "ghost": vClass = "hover:bg-neutral-100 hover:text-neutral-900"; break;
        case "link": vClass = "text-primary underline-offset-4 hover:underline"; break;
        case "primary": vClass = "bg-kido-red-600 text-white shadow-md hover:bg-kido-red-700 hover:shadow-lg hover:-translate-y-0.5 transition-transform duration-200"; break;
        case "white": vClass = "bg-white text-neutral-900 shadow-md hover:bg-neutral-50 hover:shadow-lg"; break;
        default: vClass = "bg-kido-red-600 text-white shadow-md hover:bg-kido-red-700 hover:shadow-lg hover:-translate-y-0.5 transition-transform duration-200"; break; // Default
    }

    // Sizes
    let sClass = "";
    switch (size) {
        case "sm": sClass = "h-8 px-4 text-xs"; break;
        case "lg": sClass = "h-12 px-8 text-base"; break;
        case "icon": sClass = "h-10 w-10"; break;
        case "xl": sClass = "h-14 px-10 text-lg"; break;
        default: sClass = "h-10 px-6 py-2"; break;
    }

    return cn(base, vClass, sClass);
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = "default", size = "default", asChild = false, ...props }, ref) => {
        // Comp = asChild ? Slot : "button" // I don't have radix Slot installed
        return (
            <button
                className={cn(buttonVariants(variant, size), className)}
                ref={ref}
                {...props}
            />
        );
    }
);
Button.displayName = "Button";

export { Button, buttonVariants };
