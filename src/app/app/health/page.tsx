"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, HeartPulse } from "lucide-react";
import { GlassBadge, GlassButton, GlassCard } from "@/components/glass/glass-primitives";

interface HealthPayload {
  health: {
    hasSufficientData: boolean;
    totalDataPoints: number;
    overallScore: number | null;
    pillars: { name: string; weight: string; score: number; detail: string }[];
  };
}

export default function BusinessHealthScorePage() {
  const [data, setData] = useState<HealthPayload | null>(null);

  useEffect(() => {
    fetch("/api/dashboard?range=all")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, []);

  const h = data?.health;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">Business Health Score</h1>
        <p className="text-xs text-slate-400">
          Transparent 5-pillar diagnostic computed from real workspace transactions, customers, and inventory.
        </p>
      </div>

      {!h ? (
        <GlassCard className="p-8 text-center text-xs text-slate-400">Evaluating health pillars...</GlassCard>
      ) : !h.hasSufficientData ? (
        <GlassCard variant="elevated" className="p-8 text-center space-y-4">
          <AlertCircle className="mx-auto h-9 w-9 text-amber-300" />
          <h2 className="text-xl font-semibold text-slate-100">
            Insufficient Data for Reliable Health Score
          </h2>
          <p className="mx-auto max-w-lg text-xs leading-relaxed text-slate-400">
            NEXBIZ refuses to display fabricated scores on an empty workspace. Record at least 2 Smart Khata entries and 1 catalog product to compute an accurate 5-pillar score.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/app/khata">
              <GlassButton variant="primary" size="sm">Record Smart Khata Entry</GlassButton>
            </Link>
            <Link href="/app/store">
              <GlassButton variant="secondary" size="sm">Add Product</GlassButton>
            </Link>
          </div>
        </GlassCard>
      ) : (
        <>
          <GlassCard variant="elevated" className="flex flex-wrap items-center justify-between gap-6 p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.05]">
                <span className="text-3xl font-bold text-slate-50">{h.overallScore}</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-4 w-4 text-emerald-300" />
                  <GlassBadge tone={(h.overallScore ?? 0) >= 75 ? "positive" : "warning"}>
                    {(h.overallScore ?? 0) >= 80
                      ? "Strong Operational Health"
                      : (h.overallScore ?? 0) >= 60
                        ? "Healthy with Opportunities"
                        : "Needs Attention"}
                  </GlassBadge>
                </div>
                <p className="mt-2 max-w-xl text-xs text-slate-300">
                  Weighted composite of Financial Health (25%), Sales Performance (20%), Customer Retention (20%), Inventory Management (15%), and Growth Potential (20%) across {h.totalDataPoints} live records.
                </p>
              </div>
            </div>
          </GlassCard>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {h.pillars.map((p) => (
              <GlassCard key={p.name} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-100">{p.name}</h2>
                  <GlassBadge>Weight {p.weight}</GlassBadge>
                </div>
                <div className="text-3xl font-semibold text-slate-50">
                  {p.score} <span className="text-xs font-normal text-slate-400">/ 100</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-slate-400 to-slate-100"
                    style={{ width: `${p.score}%` }}
                  />
                </div>
                <p className="text-xs text-slate-400">{p.detail}</p>
              </GlassCard>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
