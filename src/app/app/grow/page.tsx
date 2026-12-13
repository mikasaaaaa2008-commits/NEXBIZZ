"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, TrendingUp } from "lucide-react";
import { GlassBadge, GlassButton, GlassCard } from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";

interface Recommendation {
  area: string;
  priority: "High" | "Medium" | "Opportunity";
  title: string;
  rationale: string;
  actionHref: string;
  actionLabel: string;
}

export default function GrowMyBusinessPage() {
  const { business } = useWorkspace();
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard?range=all")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.recommendations) setRecs(d.recommendations);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">Grow My Business</h1>
        <p className="text-xs text-slate-400">
          Tailored growth recommendations computed from {business.name}&apos;s actual sales, expenses, inventory, customer behavior, and pricing.
        </p>
      </div>

      {loading ? (
        <GlassCard className="p-8 text-center text-xs text-slate-400">Analyzing workspace metrics...</GlassCard>
      ) : recs.length === 0 ? (
        <GlassCard className="p-8 text-center space-y-3">
          <TrendingUp className="mx-auto h-7 w-7 text-slate-400" />
          <div className="text-sm font-medium text-slate-200">
            Operations look balanced — add more orders or Smart Khata history to uncover fresh levers.
          </div>
          <Link href="/app/simulator">
            <GlassButton variant="primary" size="sm">Open What-If Simulator</GlassButton>
          </Link>
        </GlassCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {recs.map((r) => (
            <GlassCard key={r.title} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <GlassBadge>{r.area}</GlassBadge>
                  <GlassBadge
                    tone={
                      r.priority === "High"
                        ? "warning"
                        : r.priority === "Medium"
                          ? "info"
                          : "positive"
                    }
                  >
                    {r.priority} Priority
                  </GlassBadge>
                </div>
                <h2 className="mt-3 text-base font-semibold text-slate-100">{r.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{r.rationale}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10">
                <Link href={r.actionHref}>
                  <GlassButton size="sm" variant="secondary">
                    {r.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </GlassButton>
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
