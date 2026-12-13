"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";

export interface AuroraAtmosphereProps {
  /** Number of subtle star points */
  starCount?: number;
  /** Two CSS-variable backed colors for the radial overlays */
  gradientColors?: [string, string];
  /** Pulse animation duration in seconds */
  pulseDuration?: number;
  /** Animation speed multiplier (1 = default) */
  speedMultiplier?: number;
}

export interface AuroraBackgroundProps extends AuroraAtmosphereProps {
  /** Optional element ID for anchor scrolling */
  id?: string;
  /** Extra wrapper classes */
  className?: string;
  /** Content to render on top of the background */
  children?: React.ReactNode;
  /** ARIA label for the animated background */
  ariaLabel?: string;
}

function seededUnit(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Reusable live obsidian-black & smoky silver-grey aurora layers.
 * Automatically pauses animations offscreen and respects reduced-motion.
 */
export const AuroraAtmosphere: React.FC<AuroraAtmosphereProps> = ({
  starCount = 44,
  gradientColors = [
    "var(--aurora-color1, rgba(168, 174, 184, 0.14))",
    "var(--aurora-color2, rgba(74, 80, 90, 0.20))",
  ],
  pulseDuration = 12,
  speedMultiplier = 1,
}) => {
  const [colorA, colorB] = gradientColors;
  const hostRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);

    const el = hostRef.current;
    let io: IntersectionObserver | null = null;
    if (el && "IntersectionObserver" in window) {
      io = new IntersectionObserver(
        ([entry]) => setIsVisible(entry.isIntersecting),
        { threshold: 0.02 },
      );
      io.observe(el);
    }

    return () => {
      mq.removeEventListener("change", onChange);
      io?.disconnect();
    };
  }, []);

  const stars = useMemo(() => {
    const count = Math.max(0, Math.min(starCount, 100));
    return Array.from({ length: count }).map((_, i) => ({
      left: `${(seededUnit(i, 1) * 98 + 1).toFixed(2)}%`,
      top: `${(seededUnit(i, 2) * 96 + 2).toFixed(2)}%`,
      peakOpacity: Number((0.18 + seededUnit(i, 3) * 0.42).toFixed(2)),
      duration: Number(((2.8 + seededUnit(i, 4) * 3.5) / Math.max(0.4, speedMultiplier)).toFixed(2)),
      delay: Number((seededUnit(i, 5) * 4.5).toFixed(2)),
      size: seededUnit(i, 6) > 0.82 ? 2 : 1.5,
    }));
  }, [starCount, speedMultiplier]);

  const animateMotion = isVisible && !reducedMotion;
  const spd = Math.max(0.4, speedMultiplier);

  return (
    <div ref={hostRef} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Subtle pulsing radial gradients in smoky silver & graphite */}
      <div
        className="absolute inset-0 opacity-65"
        style={{
          backgroundImage: `
            radial-gradient(ellipse 72% 58% at 28% 22%, ${colorA} 0%, transparent 76%),
            radial-gradient(ellipse 68% 58% at 74% 72%, ${colorB} 0%, transparent 78%)
          `,
          backgroundSize: "100% 100%",
          animation: animateMotion ? `pulse ${(pulseDuration / spd).toFixed(1)}s ease-in-out infinite` : "none",
        }}
      />

      {/* Soft flowing obsidian, charcoal & brushed-grey atmospheric fields */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.0, ease: "easeInOut" }}
      >
        {/* Smoky silver-grey aurora drift */}
        <motion.div
          className="absolute -top-1/4 -left-1/5 h-[60%] w-[60%] rounded-full filter blur-[110px]"
          style={{
            background: "radial-gradient(circle, rgba(164, 170, 180, 0.20), rgba(38, 42, 50, 0.10) 68%, transparent 82%)",
          }}
          animate={
            animateMotion
              ? {
                  x: [-50, 62, -50],
                  y: [-22, 32, -22],
                  scale: [1, 1.18, 1],
                }
              : undefined
          }
          transition={{
            duration: 28 / spd,
            repeat: Infinity,
            repeatType: "mirror",
            ease: "easeInOut",
          }}
        />

        {/* Deep gunmetal charcoal flow */}
        <motion.div
          className="absolute -bottom-1/4 -right-1/5 h-[62%] w-[62%] rounded-full filter blur-[120px]"
          style={{
            background: "radial-gradient(circle, rgba(84, 90, 100, 0.26), rgba(18, 20, 24, 0.14) 70%, transparent 86%)",
          }}
          animate={
            animateMotion
              ? {
                  x: [48, -56, 48],
                  y: [24, -30, 24],
                  scale: [1, 1.22, 1],
                }
              : undefined
          }
          transition={{
            duration: 38 / spd,
            repeat: Infinity,
            repeatType: "mirror",
            ease: "easeInOut",
          }}
        />

        {/* Restrained cool platinum aurora ribbon */}
        <motion.div
          className="absolute left-1/4 top-1/5 h-[42%] w-[46%] rounded-full filter blur-[95px]"
          style={{
            background: "radial-gradient(ellipse, rgba(228, 232, 238, 0.11), rgba(68, 72, 80, 0.08) 60%, transparent 80%)",
          }}
          animate={
            animateMotion
              ? {
                  x: [28, -32, 28],
                  y: [-26, 30, -26],
                  rotate: [0, 160, 0],
                }
              : undefined
          }
          transition={{
            duration: 46 / spd,
            repeat: Infinity,
            repeatType: "mirror",
            ease: "easeInOut",
          }}
        />
      </motion.div>

      {/* Deep obsidian edge vignette so cards & hero contrast cleanly */}
      <div
        className="absolute inset-0"
        style={{
          background: "radial-gradient(circle at 50% 45%, transparent 32%, rgba(3, 4, 6, 0.72) 100%)",
        }}
      />

      {/* Restrained cool-white twinkling star points */}
      {stars.map((star, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full bg-slate-200"
          style={{
            left: star.left,
            top: star.top,
            width: `${star.size}px`,
            height: `${star.size}px`,
          }}
          initial={{ opacity: 0.12 }}
          animate={
            animateMotion
              ? {
                  opacity: [0.05, star.peakOpacity, 0.05],
                }
              : { opacity: star.peakOpacity * 0.5 }
          }
          transition={{
            duration: star.duration,
            repeat: Infinity,
            delay: star.delay,
          }}
        />
      ))}
    </div>
  );
};

const AuroraBackground: React.FC<AuroraBackgroundProps> = ({
  id,
  className = "",
  children,
  starCount = 48,
  gradientColors,
  pulseDuration = 12,
  speedMultiplier = 1,
  ariaLabel = "NEXBIZ obsidian aurora atmosphere",
}) => {
  return (
    <div
      id={id}
      role="region"
      aria-label={ariaLabel}
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden bg-[#040507] text-slate-50 ${className}`}
    >
      <AuroraAtmosphere
        starCount={starCount}
        gradientColors={gradientColors}
        pulseDuration={pulseDuration}
        speedMultiplier={speedMultiplier}
      />

      {/* Foreground content */}
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
};

export default AuroraBackground;
