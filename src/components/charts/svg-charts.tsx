"use client";

import React, { useState } from "react";
import { formatCurrency } from "@/lib/utils";

export interface SeriesPoint {
  label: string;
  primary: number;
  secondary?: number;
  tertiary?: number;
}

export function DualComparisonChart({
  data,
  primaryLabel = "Revenue",
  secondaryLabel = "Expenses",
  currency = "INR",
  height = 230,
}: {
  data: SeriesPoint[];
  primaryLabel?: string;
  secondaryLabel?: string;
  currency?: string;
  height?: number;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-slate-500">
        No financial records in selected period yet.
      </div>
    );
  }

  const maxVal = Math.max(
    100,
    ...data.flatMap((d) => [d.primary, d.secondary ?? 0]),
  );
  const w = 640;
  const h = height;
  const padL = 16;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const slotW = innerW / data.length;
  const barW = Math.max(8, Math.min(24, slotW * 0.3));

  const active = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-200">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-500/70" />
              {secondaryLabel}
            </span>
          )}
        </div>
        {active && (
          <div className="rounded-lg border border-white/10 bg-slate-900/90 px-2.5 py-1 text-[11px] text-slate-200">
            <span className="font-medium text-white">{active.label}:</span>{" "}
            {primaryLabel} {formatCurrency(active.primary, currency)}
            {active.secondary !== undefined && (
              <> · {secondaryLabel} {formatCurrency(active.secondary, currency)}</>
            )}
          </div>
        )}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padT + innerH * (1 - frac);
          return (
            <line
              key={frac}
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke="rgba(148,163,184,0.1)"
              strokeDasharray="4 4"
            />
          );
        })}

        {data.map((pt, i) => {
          const cx = padL + slotW * i + slotW / 2;
          const h1 = (pt.primary / maxVal) * innerH;
          const h2 = ((pt.secondary ?? 0) / maxVal) * innerH;
          const isHot = hoverIdx === i;

          return (
            <g
              key={pt.label}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={padL + slotW * i}
                y={padT}
                width={slotW}
                height={innerH}
                fill={isHot ? "rgba(255,255,255,0.03)" : "transparent"}
                rx={6}
              />
              <rect
                x={pt.secondary !== undefined ? cx - barW - 2 : cx - barW / 2}
                y={padT + innerH - h1}
                width={barW}
                height={Math.max(2, h1)}
                rx={4}
                fill={isHot ? "#f8fafc" : "#cbd5e1"}
                className="transition-all duration-300"
              />
              {pt.secondary !== undefined && (
                <rect
                  x={cx + 2}
                  y={padT + innerH - h2}
                  width={barW}
                  height={Math.max(2, h2)}
                  rx={4}
                  fill={isHot ? "#94a3b8" : "#475569"}
                  className="transition-all duration-300"
                />
              )}
              <text
                x={cx}
                y={h - 10}
                textAnchor="middle"
                fill={isHot ? "#f8fafc" : "#7c8899"}
                fontSize="11"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function SmoothAreaLineChart({
  data,
  label = "Metric",
  currency = "INR",
  isCurrency = true,
  height = 200,
}: {
  data: { label: string; value: number }[];
  label?: string;
  currency?: string;
  isCurrency?: boolean;
  height?: number;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data.length) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-slate-500">
        No data available for selected filter.
      </div>
    );
  }

  const w = 620;
  const h = height;
  const padL = 18;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const minVal = Math.min(0, ...data.map((d) => d.value));
  const maxVal = Math.max(10, ...data.map((d) => d.value));
  const span = Math.max(1, maxVal - minVal);

  const coords = data.map((d, i) => ({
    x: padL + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW),
    y: padT + innerH - ((d.value - minVal) / span) * innerH,
    ...d,
  }));

  const pathD = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${padT + innerH} L ${coords[0].x.toFixed(1)} ${padT + innerH} Z`;

  const gradId = `nbArea-${label.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <div className="relative w-full">
      <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        {hoverIdx !== null && coords[hoverIdx] && (
          <span className="rounded-lg border border-white/10 bg-slate-900/90 px-2 py-0.5 text-slate-100">
            {coords[hoverIdx].label}:{" "}
            {isCurrency
              ? formatCurrency(coords[hoverIdx].value, currency)
              : coords[hoverIdx].value}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(226,232,240,0.28)" />
            <stop offset="100%" stopColor="rgba(226,232,240,0.0)" />
          </linearGradient>
        </defs>
        <line
          x1={padL}
          y1={padT + innerH}
          x2={w - padR}
          y2={padT + innerH}
          stroke="rgba(148,163,184,0.16)"
        />
        <path d={areaD} fill={`url(#${gradId})`} />
        <path d={pathD} fill="none" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((pt, i) => (
          <g
            key={pt.label}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === i ? 6 : 3.5}
              fill={hoverIdx === i ? "#ffffff" : "#94a3b8"}
              stroke="#0b0e14"
              strokeWidth="2"
            />
            <text x={pt.x} y={h - 8} textAnchor="middle" fill="#7c8899" fontSize="11">
              {pt.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function DonutSegmentChart({
  segments,
  currency = "INR",
}: {
  segments: { label: string; value: number }[];
  currency?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const total = segments.reduce((acc, s) => acc + Math.max(0, s.value), 0);
  if (total <= 0) {
    return (
      <div className="flex h-44 items-center justify-center text-xs text-slate-500">
        Add sales or transactions to view distribution.
      </div>
    );
  }

  const palette = ["#e2e8f0", "#9fb3c8", "#64748b", "#475569", "#334155"];
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          {segments.map((seg, i) => {
            const frac = Math.max(0, seg.value) / total;
            const dash = frac * circumference;
            const offset = -cumulative * circumference;
            cumulative += frac;
            return (
              <circle
                key={seg.label}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={palette[i % palette.length]}
                strokeWidth={hoverIdx === i ? 22 : 18}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] text-slate-400">
            {hoverIdx !== null ? segments[hoverIdx]?.label : "Total"}
          </span>
          <span className="text-xs font-semibold text-slate-100">
            {hoverIdx !== null
              ? formatCurrency(segments[hoverIdx]?.value ?? 0, currency)
              : formatCurrency(total, currency)}
          </span>
        </div>
      </div>

      <div className="flex w-full flex-col gap-2">
        {segments.map((seg, i) => {
          const pct = ((seg.value / total) * 100).toFixed(1);
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="flex items-center justify-between rounded-lg px-2 py-1 text-xs transition hover:bg-white/5"
            >
              <span className="flex items-center gap-2 text-slate-200">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: palette[i % palette.length] }}
                />
                <span className="truncate max-w-[140px]">{seg.label}</span>
              </span>
              <span className="font-mono text-slate-400">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarList({
  items,
  currency = "INR",
  isCurrency = true,
}: {
  items: { label: string; value: number; sub?: string }[];
  currency?: string;
  isCurrency?: boolean;
}) {
  if (!items.length) {
    return <div className="py-6 text-center text-xs text-slate-500">No items recorded yet.</div>;
  }
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.max(4, Math.min(100, (item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate pr-2 font-medium text-slate-200">{item.label}</span>
              <span className="shrink-0 font-mono text-slate-300">
                {isCurrency ? formatCurrency(item.value, currency) : item.value}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-slate-500 to-slate-200 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            {item.sub && <p className="text-[11px] text-slate-500">{item.sub}</p>}
          </div>
        );
      })}
    </div>
  );
}
