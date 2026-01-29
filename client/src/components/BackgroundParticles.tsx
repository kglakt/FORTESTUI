import React, { useEffect, useRef } from 'react';

interface BackgroundParticlesProps {
    density?: number;
    speed?: number;
    interactive?: boolean;
    mode?: "default" | "slideshow";
}

export const BackgroundParticles: React.FC<BackgroundParticlesProps> = ({
    density = 50,
    speed = 0.5,
    interactive = true,
    mode = "default"
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        canvas.width = width;
        canvas.height = height;

        const particles: Particle[] = [];
        const particleCount = Math.floor((width * height) / 15000) * (density / 50); // Responsive count

        class Particle {
            x: number;
            y: number;
            vx: number;
            vy: number;
            size: number;
            color: string;

            constructor() {
                this.x = Math.random() * width;
                this.y = Math.random() * height;
                this.vx = (Math.random() - 0.5) * speed;
                this.vy = (Math.random() - 0.5) * speed;
                this.size = Math.random() * 3 + 1; // Size 1-4
                // Soft Google-ish colors
                const colors = ['rgba(66, 133, 244, 0.15)', 'rgba(234, 67, 53, 0.15)', 'rgba(251, 188, 5, 0.15)', 'rgba(52, 168, 83, 0.15)'];
                this.color = colors[Math.floor(Math.random() * colors.length)] ?? 'rgba(0,0,0,0.1)';
            }

            update() {
                this.x += this.vx;
                this.y += this.vy;

                if (this.x < 0) this.x = width;
                if (this.x > width) this.x = 0;
                if (this.y < 0) this.y = height;
                if (this.y > height) this.y = 0;
            }

            draw() {
                if (!ctx) return;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = this.color;
                ctx.fill();
            }
        }

        const init = () => {
            particles.length = 0;
            for (let i = 0; i < particleCount; i++) {
                particles.push(new Particle());
            }
        };

        const animate = () => {
            if (!ctx) return;
            ctx.clearRect(0, 0, width, height);
            particles.forEach(p => {
                p.update();
                p.draw();
            });
            requestAnimationFrame(animate);
        };

        const handleResize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width;
            canvas.height = height;
            init();
        };

        window.addEventListener('resize', handleResize);
        init();
        animate();

        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, [density, speed]);

    return (
        <div ref={containerRef} className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-white/50">
            <canvas ref={canvasRef} className="opacity-60" />
        </div>
    );
};
