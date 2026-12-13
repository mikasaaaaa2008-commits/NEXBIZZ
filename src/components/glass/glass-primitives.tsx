"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Attaches high-frequency pointer coordinates to CSS variables (--gx, --gy, --go)
 * without triggering React re-renders. Automatically disabled on touch/reduced-motion.
 */
export function useCursorReflection<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);
  const rafRef = useRef<number>(0);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<T>) => {
      if (!enabled || e.pointerType === "touch") return;
      const el = ref.current;
      if (!el) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--gx", `${clientX - rect.left}px`);
        el.style.setProperty("--gy", `${clientY - rect.top}px`);
        el.style.setProperty("--go", "1");
      });
    },
    [enabled],
  );

  const onPointerLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(rafRef.current);
    el.style.setProperty("--go", "0");
  }, []);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  return { ref, onPointerMove, onPointerLeave };
}

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "subtle";
  reactive?: boolean;
}

export function GlassCard({
  variant = "default",
  reactive = true,
  className = "",
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: GlassCardProps) {
  const { ref, onPointerMove: handleMove, onPointerLeave: handleLeave } =
    useCursorReflection<HTMLDivElement>(reactive);

  const variantClass =
    variant === "elevated"
      ? "nb-glass-elevated"
      : variant === "subtle"
        ? "nb-glass-subtle"
        : "nb-glass";

  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        handleMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        handleLeave();
        onPointerLeave?.(e);
      }}
      className={cn(
        "rounded-2xl",
        variantClass,
        reactive && "nb-reactive",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  reactive?: boolean;
}

export function GlassButton({
  variant = "secondary",
  size = "md",
  reactive = true,
  className = "",
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: GlassButtonProps) {
  const { ref, onPointerMove: handleMove, onPointerLeave: handleLeave } =
    useCursorReflection<HTMLButtonElement>(reactive);

  const sizeClass =
    size === "sm"
      ? "h-8 px-3 text-xs rounded-xl gap-1.5"
      : size === "lg"
        ? "h-12 px-6 text-sm rounded-2xl gap-2.5"
        : "h-10 px-4 text-sm rounded-xl gap-2";

  const variantClass =
    variant === "primary"
      ? "bg-gradient-to-b from-slate-100 to-slate-300 text-slate-950 font-semibold border border-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_28px_-10px_rgba(226,232,240,0.35)] hover:from-white hover:to-slate-200"
      : variant === "danger"
        ? "bg-rose-950/50 text-rose-200 border border-rose-400/25 hover:bg-rose-900/50 hover:border-rose-400/40"
        : variant === "ghost"
          ? "bg-transparent text-slate-300 border border-transparent hover:bg-white/[0.06] hover:text-white"
          : "nb-glass text-slate-100 hover:bg-slate-800/70";

  const innerGap = size === "sm" ? "gap-1.5" : size === "lg" ? "gap-2.5" : "gap-2";

  return (
    <button
      ref={ref}
      onPointerMove={(e) => {
        handleMove(e);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        handleLeave();
        onPointerLeave?.(e);
      }}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-300 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
        sizeClass,
        variantClass,
        reactive && variant !== "ghost" && "nb-reactive",
        className,
      )}
      {...props}
    >
      <span className={cn("inline-flex items-center justify-center", innerGap)}>{children}</span>
    </button>
  );
}

export function GlassInput({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-xl border border-white/12 bg-black/35 px-3.5 text-sm text-slate-100 placeholder:text-slate-500 backdrop-blur-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition focus:border-white/30 focus:bg-black/50 focus:outline-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function GlassTextarea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 backdrop-blur-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition focus:border-white/30 focus:bg-black/50 focus:outline-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function GlassSelect({
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-xl border border-white/12 bg-[#0a0c10]/85 px-3 text-sm text-slate-100 backdrop-blur-lg transition focus:border-white/30 focus:outline-none disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function GlassBadge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: "neutral" | "positive" | "warning" | "danger" | "info";
  className?: string;
  children: React.ReactNode;
}) {
  const toneClass =
    tone === "positive"
      ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-200"
      : tone === "warning"
        ? "border-amber-400/25 bg-amber-500/10 text-amber-200"
        : tone === "danger"
          ? "border-rose-400/25 bg-rose-500/10 text-rose-200"
          : tone === "info"
            ? "border-sky-400/25 bg-sky-500/10 text-sky-200"
            : "border-slate-300/15 bg-slate-400/10 text-slate-200";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        toneClass,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function GlassModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={cn("nb-glass-elevated w-full rounded-2xl p-6 text-slate-100", maxWidth)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-50">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
