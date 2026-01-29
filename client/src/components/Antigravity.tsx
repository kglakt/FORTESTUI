import React, { useEffect, useRef } from 'react';
import { useLocation } from "react-router-dom";

type Mode = "default" | "gameplay" | "login" | "lobby";

interface AntigravityProps {
    enabled?: boolean;
}

const PALETTE = {
    default: ["#FF6B6B", "#4ECDC4", "#FFE66D", "#95E1D3", "#F38181"],
    gameplay: ["#e11d48", "#2563eb", "#d97706", "#dc2626", "#4f46e5"], // Use Logic Colors for Gameplay too for consistency
    login: ["#e11d48", "#2563eb", "#d97706", "#dc2626", "#4f46e5"], // Stronger Kido/DMS brand colors
    lobby: ["#3b82f6", "#10b981", "#8b5cf6", "#f43f5e", "#f59e0b"] // 500-weight colors (Blue, Emerald, Violet, Rose, Amber) for visibility
};

export function AntigravityMouseField({ enabled = true }: AntigravityProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const location = useLocation();

    let mode: Mode = "default";
    if (location.pathname.startsWith("/game")) mode = "gameplay";
    else if (location.pathname === "/login" || location.pathname === "/register") mode = "login";
    else if (location.pathname === "/" || location.pathname === "/tickets") mode = "lobby"; // Explicit Lobby Mode + Tickets


    useEffect(() => {
        if (!enabled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d", { alpha: true });
        if (!ctx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        let animationId: number;
        let particles: Particle[] = [];
        let mouse = { x: -9999, y: -9999, active: false };
        let uiRects: DOMRect[] = []; // UI Mask Rects

        // Adjust density/params based on mode
        let density = 0.00008;
        let connectionDistance = 130;
        let mouseRadius = 180;
        let speedMultiplier = 0.8;
        let baseLineWidth = 1;
        let baseOpacity = 0.2;

        if (mode === "gameplay") {
            density = 0.00015; // Increased density significantly (was 0.00004)
            connectionDistance = 150; // Connect further
            mouseRadius = 180;
            speedMultiplier = 0.6; // More movement
            baseOpacity = 0.5; // Much more visible (was 0.08)
            baseLineWidth = 1.5; // Thicker lines
        } else if (mode === "login") {
            // "Dày đặc hơn" as originally requested for Login
            density = 0.00018;
            connectionDistance = 160;
            mouseRadius = 220;
            speedMultiplier = 0.6;
            baseLineWidth = 1.5;
            baseOpacity = 0.55;
        } else if (mode === "lobby") {
            // Optimized for Lobby: Now typically behind UI, so we can be bolder
            density = 0.00012;
            connectionDistance = 120;
            mouseRadius = 220;
            speedMultiplier = 0.6;
            baseLineWidth = 1.0; // Restored visibility
            baseOpacity = 0.6; // Increased from 0.35 because it's behind a layer
        }

        const particleCount = Math.min(Math.floor(width * height * density), (mode === "login") ? 400 : (mode === "lobby" || mode === "gameplay" ? 350 : 250));
        const colors = PALETTE[mode];

        // UI Mask Update Function
        const updateUiRects = () => {
            if (mode !== "lobby") {
                uiRects = [];
                return;
            }
            // Select cards and main containers
            const elements = document.querySelectorAll(".rounded-3xl, header, .card, [data-component='card']");
            uiRects = Array.from(elements).map(el => el.getBoundingClientRect());
        };

        class Particle {
            x: number;
            y: number;
            vx: number;
            vy: number;
            size: number;
            color: string;
            visible: boolean; // For filtering

            constructor() {
                this.x = Math.random() * width;
                this.y = Math.random() * height;
                this.vx = (Math.random() - 0.5) * speedMultiplier;
                this.vy = (Math.random() - 0.5) * speedMultiplier;
                this.size = Math.random() * 2.5 + 1.5;
                this.color = colors[Math.floor(Math.random() * colors.length)] || "#000000";
                this.visible = true;
            }

            update() {
                // Mouse physics (Antigravity Repel)
                if (mouse.active) {
                    const dx = mouse.x - this.x;
                    const dy = mouse.y - this.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < mouseRadius) {
                        const forceDirectionX = dx / distance;
                        const forceDirectionY = dy / distance;
                        const force = (mouseRadius - distance) / mouseRadius;

                        const repulsion = force * 6;
                        this.vx -= forceDirectionX * repulsion;
                        this.vy -= forceDirectionY * repulsion;
                    }
                }

                this.x += this.vx;
                this.y += this.vy;

                // Friction
                this.vx *= 0.96;
                this.vy *= 0.96;

                // Base ambient movement
                if (Math.abs(this.vx) < 0.2) this.vx += (Math.random() - 0.5) * 0.05;
                if (Math.abs(this.vy) < 0.2) this.vy += (Math.random() - 0.5) * 0.05;

                // Screen Wrap
                if (this.x < 0) this.x = width;
                if (this.x > width) this.x = 0;
                if (this.y < 0) this.y = height;
                if (this.y > height) this.y = 0;

                // UI Mask Check (Disabled: Z-Index handling now places canvas behind UI)
                this.visible = true;
                /*
                if (mode === "lobby" && uiRects.length > 0) {
                    const pad = 25; // Buffer equivalent to "UI mask padding"
                    for (const r of uiRects) {
                         if (this.x > r.left - pad && this.x < r.right + pad &&
                             this.y > r.top - pad && this.y < r.bottom + pad) {
                             this.visible = false;
                             break;
                         }
                    }
                }
                */
            }

            draw() {
                if (!ctx || !this.visible) return;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.fill();
            }
        }

        const init = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
            particles = [];

            updateUiRects();

            const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            if (motionQuery.matches) return;

            for (let i = 0; i < particleCount; i++) {
                particles.push(new Particle());
            }
        };

        const connect = () => {
            const distSqLimit = connectionDistance * connectionDistance;
            ctx.lineWidth = baseLineWidth;

            let drawnLines = 0;
            const maxLinesPerFrame = 800; // Cap to prevent spiderweb overload

            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const pA = particles[i];
                    const pB = particles[j];
                    if (!pA || !pB) continue;

                    // Don't connect hidden particles (UI masked)
                    if (!pA.visible || !pB.visible) continue;

                    const dx = pA.x - pB.x;
                    const dy = pA.y - pB.y;
                    const distSq = dx * dx + dy * dy;

                    if (distSq < distSqLimit) {
                        const alpha = baseOpacity * (1 - distSq / distSqLimit);
                        const stickColor = (mode === "lobby") ? `rgba(80,80,90,${alpha})` : `rgba(100,100,100,${alpha})`;
                        ctx.strokeStyle = stickColor;

                        ctx.beginPath();
                        ctx.moveTo(pA.x, pA.y);
                        ctx.lineTo(pB.x, pB.y);
                        ctx.stroke();

                        drawnLines++;
                        if (mode === "lobby" && drawnLines > maxLinesPerFrame) return; // Optimization Cap
                    }
                }
            }
        };

        const animate = () => {
            ctx.clearRect(0, 0, width, height);

            // Soft update rects every frame? No, too heavy. 
            // Rely on resize. But dynamic content?
            // Let's do a loose update every 60 frames? 
            // For now, assume static layout after load.

            particles.forEach(p => {
                p.update();
                p.draw();
            });

            connect();
            animationId = requestAnimationFrame(animate);
        };

        const handleResize = () => {
            init();
            // small delay to allow react layout to settle
            setTimeout(updateUiRects, 100);
        };
        const handleMouseMove = (e: MouseEvent) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
            mouse.active = true;
        };
        const handleMouseLeave = () => { mouse.active = false; };

        // Periodic check for UI changes (e.g. tabs change size)
        const intervalId = setInterval(updateUiRects, 2000);

        window.addEventListener("resize", handleResize);
        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseout", handleMouseLeave);

        init();
        animate();

        return () => {
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseout", handleMouseLeave);
            clearInterval(intervalId);
            cancelAnimationFrame(animationId);
        };
    }, [enabled, mode]);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-0" /* z-0 to strictly stay behind all z-10/z-20 content */
            style={{
                opacity: mode === "gameplay" ? 0.8 : 1, // High opacity for visibility
                mixBlendMode: "multiply",
                transition: "opacity 1s ease-in-out"
            }}
        />
    );
}
