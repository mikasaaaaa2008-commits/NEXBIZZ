"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChefHat, ExternalLink, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { GlassBadge, GlassButton, GlassCard } from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";

export default function ExampleBusinessPage() {
  const router = useRouter();
  const { business, refreshWorkspace } = useWorkspace();
  const [loading, setLoading] = useState(false);

  const launchOrResetDemo = async (reset = false) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: reset ? "reset" : "launch" }),
      });
      if (res.ok) {
        await refreshWorkspace();
        router.push("/app");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">Explore Example Business</h1>
        <p className="text-xs text-slate-400">
          Switch into an isolated Sweet Crumbs Bakery sandbox or start your own private workspace.
        </p>
      </div>

      <GlassCard variant="elevated" className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <GlassBadge tone="info">
            <ChefHat className="h-3.5 w-3.5" />
            Sweet Crumbs Bakery
          </GlassBadge>
          <GlassBadge>Isolated Demo Business</GlassBadge>
        </div>

        <h2 className="text-2xl font-semibold text-slate-50">
          Home-Based Artisan Bakery · Chandigarh
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
          Explore realistic bakery products, 6 months of Smart Khata ledger records, customer loyalty tiers, low-stock alerts, GST invoices, Product Trial Lab tests, What-If pricing scenarios, and Jarvis AI — completely isolated from real user accounts.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <GlassButton variant="primary" onClick={() => launchOrResetDemo(false)} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Explore Demo Business
          </GlassButton>

          <Link href="/signup">
            <GlassButton variant="secondary">Start My Own Business</GlassButton>
          </Link>

          <Link href="/store/sweet-crumbs-bakery" target="_blank">
            <GlassButton variant="ghost">
              <ExternalLink className="h-4 w-4" />
              View Public Bakery Storefront
            </GlassButton>
          </Link>

          {business.isDemo && (
            <GlassButton variant="secondary" onClick={() => launchOrResetDemo(true)} disabled={loading}>
              <RotateCcw className="h-4 w-4" />
              Reset Demo Sandbox
            </GlassButton>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
