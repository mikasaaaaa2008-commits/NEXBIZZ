"use client";

import React, { useEffect, useRef } from "react";

export type JarvisOrbState = "idle" | "listening" | "processing" | "speaking" | "inactive";

interface Particle {
  // Spherical coordinates on unit sphere
  theta: number;
  phi: number;
  // Ring target angle for listening state
  ringAngle: number;
  ringJitter: number;
  // Per-particle phase & brightness
  phase: number;
  size: number;
  tone: number;
  // Current interpolated 3D position
  x: number;
  y: number;
  z: number;
}

export function JarvisOrb({
  state = "idle",
  audioLevel = 0,
  size = 240,
  particleCount = 1600,
  className = "",
}: {
  state?: JarvisOrbState;
  audioLevel?: number;
  size?: number;
  particleCount?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef({ state, audioLevel, inView: true });
  liveRef.current.state = state;
  liveRef.current.audioLevel = audioLevel;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Build deterministic Fibonacci-like sphere + ring distribution
    const count = reducedMotion ? Math.min(500, particleCount) : particleCount;
    const particles: Particle[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const phi = Math.acos(Math.max(-1, Math.min(1, y)));
      const theta = goldenAngle * i;
      const sx = Math.sin(phi) * Math.cos(theta);
      const sy = Math.cos(phi);
      const sz = Math.sin(phi) * Math.sin(theta);
      particles.push({
        theta,
        phi,
        ringAngle: (i / count) * Math.PI * 2 + (i % 7) * 0.09,
        ringJitter: ((i % 19) - 9) * 0.012,
        phase: (i * 0.6180339887) % (Math.PI * 2),
        size: i % 5 === 0 ? 1.55 : i % 2 === 0 ? 1.15 : 0.85,
        tone: 175 + ((i * 37) % 75),
        x: sx,
        y: sy,
        z: sz,
      });
    }

    let io: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        ([entry]) => {
          liveRef.current.inView = entry.isIntersecting;
        },
        { threshold: 0.02 },
      );
      io.observe(canvas);
    }

    let raf = 0;
    let t = 0;
    let last: number | null = null;
    let smoothAudio = 0;
    let ringMorph = 0;

    const render = (now: number) => {
      const dt = last === null ? 0.016 : Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;

      if (liveRef.current.inView) {
        const curState = liveRef.current.state;
        const targetAudio = Math.max(0, Math.min(1, liveRef.current.audioLevel));
        smoothAudio += (targetAudio - smoothAudio) * (1 - Math.exp(-dt * 12));

        const targetRing = curState === "listening" ? 1 : 0;
        ringMorph += (targetRing - ringMorph) * (1 - Math.exp(-dt * 6.5));

        const speedFactor =
          curState === "processing"
            ? 2.2
            : curState === "speaking"
              ? 1.35
              : curState === "listening"
                ? 0.9
                : curState === "inactive"
                  ? 0.25
                  : 0.55;

        if (!reducedMotion) {
          t += dt * speedFactor;
        }

        ctx.clearRect(0, 0, size, size);
        const cx = size / 2;
        const cy = size / 2;
        const baseRadius = size * (curState === "inactive" ? 0.28 : 0.33);

        // Ambient silver core halo
        const haloAlpha =
          curState === "listening"
            ? 0.16 + smoothAudio * 0.14
            : curState === "speaking"
              ? 0.15 + smoothAudio * 0.16
              : curState === "processing"
                ? 0.14 + Math.sin(t * 3.2) * 0.05
                : curState === "inactive"
                  ? 0.05
                  : 0.10;

        const halo = ctx.createRadialGradient(
          cx,
          cy,
          Math.max(0.5, baseRadius * 0.12),
          cx,
          cy,
          Math.max(1, baseRadius * 1.45),
        );
        halo.addColorStop(0, `rgba(218, 228, 242, ${haloAlpha.toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(118, 138, 168, ${(haloAlpha * 0.45).toFixed(3)})`);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(1, baseRadius * 1.45), 0, Math.PI * 2);
        ctx.fill();

        const rotY = t * 0.65;
        const rotX = curState === "processing" ? Math.sin(t * 0.8) * 0.48 : Math.sin(t * 0.35) * 0.18;
        const cosY = Math.cos(rotY);
        const sinY = Math.sin(rotY);
        const cosX = Math.cos(rotX);
        const sinX = Math.sin(rotX);

        const lerpRate = Math.max(0, Math.min(1, 1 - Math.exp(-dt * 8)));

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];

          // Base sphere coordinates with gentle breathing / speaking harmonic wave
          const speakRipple =
            curState === "speaking"
              ? Math.sin(p.phi * 6 - t * 6.5) * (0.04 + smoothAudio * 0.14)
              : curState === "processing"
                ? Math.sin(p.theta * 3 + t * 4.5) * 0.07
                : Math.sin(t * 1.6 + p.phase) * 0.025;

          const rSphere = 1 + speakRipple;
          const sx = rSphere * Math.sin(p.phi) * Math.cos(p.theta);
          const sy = rSphere * Math.cos(p.phi);
          const sz = rSphere * Math.sin(p.phi) * Math.sin(p.theta);

          // Rotate sphere
          const rx1 = sx * cosY - sz * sinY;
          const rz1 = sx * sinY + sz * cosY;
          const ry2 = sy * cosX - rz1 * sinX;
          const rz2 = sy * sinX + rz1 * cosX;

          // Circular listening ring target
          const ringR = 1.06 + p.ringJitter + smoothAudio * 0.18 * Math.sin(p.ringAngle * 4 + t * 5);
          const txRing = Math.cos(p.ringAngle + t * 0.45) * ringR;
          const tyRing = Math.sin(p.ringAngle + t * 0.45) * ringR;
          const tzRing = Math.sin(p.ringAngle * 3 + t * 2) * 0.12;

          const targetX = rx1 * (1 - ringMorph) + txRing * ringMorph;
          const targetY = ry2 * (1 - ringMorph) + tyRing * ringMorph;
          const targetZ = rz2 * (1 - ringMorph) + tzRing * ringMorph;

          p.x += (targetX - p.x) * lerpRate;
          p.y += (targetY - p.y) * lerpRate;
          p.z += (targetZ - p.z) * lerpRate;

          // Perspective projection
          const denom = 2.6 - p.z * 0.85;
          if (!Number.isFinite(denom) || denom <= 0.2) continue;
          const persp = 2.6 / denom;
          const px = cx + p.x * baseRadius * persp;
          const py = cy + p.y * baseRadius * persp;
          const dotRadius = Math.max(0.15, p.size * persp * 0.72);
          const depthAlpha = Math.max(0.14, Math.min(0.92, (p.z + 1.25) * 0.42));
          const finalAlpha =
            curState === "inactive" ? depthAlpha * 0.42 : depthAlpha * (0.78 + smoothAudio * 0.22);

          const shade = Math.min(248, Math.round(p.tone + (p.z > 0 ? 22 : -18)));
          ctx.fillStyle = `rgba(${shade}, ${Math.min(252, shade + 4)}, ${Math.min(255, shade + 10)}, ${finalAlpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Central J / JARVIS identity inside listening ring
        if (ringMorph > 0.18) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, ringMorph);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "rgba(241, 245, 249, 0.94)";
          ctx.font = `600 ${Math.round(size * 0.16)}px "DM Sans", ui-sans-serif, system-ui, sans-serif`;
          ctx.fillText("J", cx, cy - size * 0.03);
          ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
          ctx.font = `500 ${Math.round(size * 0.045)}px ui-monospace, monospace`;
          ctx.fillText("JARVIS", cx, cy + size * 0.08);
          ctx.restore();
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, [size, particleCount]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      aria-label={`Jarvis particle assistant visualization (${state})`}
      className={`block select-none ${className}`}
    />
  );
}

export default JarvisOrb;
