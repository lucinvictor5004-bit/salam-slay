"use client";

import React, { useEffect, useRef } from "react";

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: number;
}

interface HeroEmbersCanvasProps {
  density?: number;
  className?: string;
}

/**
 * 60fps Canvas 2D rising molten-amber embers & sparks for the Hero crystal & Ceremony stage.
 * Automatically disables animation under prefers-reduced-motion.
 */
export function HeroEmbersCanvas({ density = 58, className = "" }: HeroEmbersCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const spawn = (randomY = false): Ember => {
      const spreadX = width * 0.55;
      return {
        x: width * 0.5 + (Math.random() - 0.5) * spreadX,
        y: randomY ? Math.random() * height : height * (0.65 + Math.random() * 0.35),
        vx: (Math.random() - 0.5) * 0.45,
        vy: -(0.35 + Math.random() * 1.15),
        size: 1 + Math.random() * 2.6,
        alpha: 0.35 + Math.random() * 0.65,
        life: 0,
        maxLife: 140 + Math.random() * 200,
        hue: 18 + Math.random() * 24,
      };
    };

    const embers: Ember[] = Array.from({ length: density }, () => spawn(true));

    const loop = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < embers.length; i += 1) {
        const e = embers[i]!;
        e.life += 1;
        e.x += e.vx + Math.sin(e.life * 0.03 + i) * 0.28;
        e.y += e.vy;

        const progress = e.life / e.maxLife;
        const fade = progress < 0.2 ? progress / 0.2 : Math.max(0, 1 - (progress - 0.2) / 0.8);
        const a = e.alpha * fade;

        if (e.life >= e.maxLife || e.y < -12) {
          embers[i] = spawn(false);
          continue;
        }

        const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size * 3.2);
        grad.addColorStop(0, `hsla(${e.hue + 14}, 100%, 82%, ${a})`);
        grad.addColorStop(0.45, `hsla(${e.hue}, 100%, 56%, ${a * 0.65})`);
        grad.addColorStop(1, `hsla(${e.hue}, 100%, 40%, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
