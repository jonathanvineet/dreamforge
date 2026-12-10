"use client";

import { useEffect, useRef } from "react";

/**
 * The landing's rising dots, carried quietly onto every inner page: embers rise from the foot of the screen as the
 * page scrolls down, faster scrolling sends more. Behind the content, drawn only while something moves, and absent
 * under reduced motion.
 */
export function Embers() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    type E = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; hue: number };
    const embers: E[] = [];
    let W = 0, H = 0, dpr = 1, raf = 0, last = performance.now(), lastY = window.scrollY, speed = 0, acc = 0;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (boost: number) => {
      embers.push({
        x: Math.random() * W, y: H + 6,
        vx: (Math.random() - 0.5) * 14, vy: -(40 + Math.random() * 70) * boost,
        life: 0, max: 2.2 + Math.random() * 2.6, r: 0.8 + Math.random() * 1.6, hue: 18 + Math.random() * 22,
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const y = window.scrollY, dy = y - lastY; lastY = y;
      speed += (Math.max(0, dy) / Math.max(dt, 1 / 120) - speed) * 0.25;
      acc += Math.min(6, speed * dt * 0.03);
      while (acc >= 1 && embers.length < 160) { acc -= 1; spawn(1 + Math.min(1.4, speed / 1800)); }

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += dt;
        if (e.life > e.max || e.y < -10) { embers.splice(i, 1); continue; }
        e.vx += Math.sin((e.life + i) * 2.1) * 6 * dt;
        e.x += e.vx * dt; e.y += e.vy * dt; e.vy *= 1 - 0.15 * dt;
        const t = e.life / e.max, a = Math.sin(Math.PI * Math.min(1, t * 1.2)) * 0.85;
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 5);
        g.addColorStop(0, `hsla(${e.hue},100%,62%,${a})`);
        g.addColorStop(0.25, `hsla(${e.hue},100%,52%,${a * 0.35})`);
        g.addColorStop(1, `hsla(${e.hue},100%,50%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 5, 0, Math.PI * 2); ctx.fill();
      }
      raf = embers.length || speed > 4 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", wake, { passive: true });
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}
