"use client";

import React from "react";
import { cn } from "@/lib/utils";

export function NexbizLogo({
  size = "md",
  showTagline = false,
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}) {
  const iconSize = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-12 w-12" : "h-9 w-9";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-200/20 bg-gradient-to-br from-slate-800/90 via-[#0e1219] to-black shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_-8px_rgba(0,0,0,0.8)]",
          iconSize,
        )}
      >
        <svg viewBox="0 0 36 36" className="h-[62%] w-[62%]" aria-hidden="true">
          <defs>
            <linearGradient id="nbLogoGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
          <path
            d="M8 28V8h3.6l12.8 15.2V8H28v20h-3.6L11.6 12.8V28H8z"
            fill="url(#nbLogoGrad)"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className={cn("font-semibold tracking-[0.14em] text-slate-100", textSize)}>
          NEX<span className="text-slate-400">BIZ</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[10px] tracking-[0.18em] text-slate-400 uppercase">
            Business OS
          </span>
        )}
      </div>
    </div>
  );
}
