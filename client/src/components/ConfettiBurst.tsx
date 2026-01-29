import React, { useEffect, useRef, useState } from 'react';

interface ConfettiBurstProps {
    active: boolean;
    duration?: number;
}

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ active, duration = 3000 }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!active) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        let particles: Particle[] = [];
        const colors = ['#EA4335', '#FBBC05', '#34A853', '#4285F4'];

        class Particle {
            x: number;
            y: number;
            vx: number;
            vy: number;
            gravity: number;
            color: string;
            rotation: number;
            rotationSpeed: number;
            size: number;

            constructor() {
                this.x = canvas!.width / 2;
                this.y = canvas!.height / 2;
                this.vx = (Math.random() - 0.5) * 20;
                this.vy = (Math.random() - 0.5) * 20 - 5;
                this.gravity = 0.5;
                this.color = colors[Math.floor(Math.random() * colors.length)] ?? '#FF0000';
                this.rotation = Math.random() * 360;
                this.rotationSpeed = (Math.random() - 0.5) * 10;
                this.size = Math.random() * 10 + 5;
            }

            update() {
                this.x += this.vx;
                this.y += this.vy;
                this.vy += this.gravity;
                this.rotation += this.rotationSpeed;
            }

            draw() {
                if (!ctx) return;
                ctx.save();
                ctx.translate(this.x, this.y);
                ctx.rotate((this.rotation * Math.PI) / 180);
                ctx.fillStyle = this.color;
                ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
                ctx.restore();
            }
        }

        for (let i = 0; i < 150; i++) {
            particles.push(new Particle());
        }

        let animationId: number;
        let startTime = Date.now();

        const animate = () => {
            const now = Date.now();
            if (now - startTime > duration) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                return;
            }

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(p => {
                p.update();
                p.draw();
            });
            // Remove off-screen particles
            particles = particles.filter(p => p.y < canvas.height + 100);

            if (particles.length > 0) {
                animationId = requestAnimationFrame(animate);
            }
        };

        animate();

        return () => {
            cancelAnimationFrame(animationId);
        };
    }, [active, duration]);

    if (!active) return null;

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 z-50 pointer-events-none"
        />
    );
};
