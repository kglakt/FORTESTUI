import type { Config } from "tailwindcss";

export default {
    content: ["./index.html", "./src/**/*.{ts,tsx}"],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            borderRadius: {
                '4xl': '2rem',
                '5xl': '2.5rem',
            },
            animation: {
                'float': 'float 6s ease-in-out infinite',
                'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-10px)' },
                }
            },
            colors: {
                kido: {
                    red: {
                        500: "rgb(var(--kido-red-500) / <alpha-value>)",
                        600: "rgb(var(--kido-red-600) / <alpha-value>)",
                        700: "rgb(var(--kido-red-700) / <alpha-value>)"
                    }
                },
                neutral: {
                    50: "rgb(var(--neutral-50) / <alpha-value>)",
                    100: "rgb(var(--neutral-100) / <alpha-value>)",
                    200: "rgb(var(--neutral-200) / <alpha-value>)",
                    300: "rgb(var(--neutral-300) / <alpha-value>)",
                    900: "rgb(var(--neutral-900) / <alpha-value>)"
                },
                accent: {
                    gold: "rgb(var(--accent-gold) / <alpha-value>)",
                    peach: "rgb(var(--accent-peach) / <alpha-value>)"
                },
                semantic: {
                    success: "rgb(var(--semantic-success) / <alpha-value>)",
                    warning: "rgb(var(--semantic-warning) / <alpha-value>)",
                    error: "rgb(var(--semantic-error) / <alpha-value>)",
                    info: "rgb(var(--semantic-info) / <alpha-value>)"
                }
            }
        }
    },
    plugins: []
} satisfies Config;
