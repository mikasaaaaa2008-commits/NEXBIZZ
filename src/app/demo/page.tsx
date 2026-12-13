"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Store,
} from "lucide-react";
import AuroraBackground from "@/components/ui/aurora-background";
import { NexbizLogo } from "@/components/brand/nexbiz-logo";
import { GlassBadge, GlassButton, GlassCard } from "@/components/glass/glass-primitives";

export default function DemoGatewayPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);

  const launchDemo = async (reset = false) => {
    if (reset) setResetting(true);
    else setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: reset ? "reset" : "launch" }),
      });
      if (res.ok) router.push("/app");
    } finally {
      setLoading(false);
      setResetting(false);
    }
  };

  return (
    <AuroraBackground className="min-h-screen px-4 py-10 sm:px-6" starCount={40}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Landing Page
          </Link>
          <NexbizLogo size="sm" />
        </div>

        <GlassCard variant="elevated" className="p-7 sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <GlassBadge tone="info">
              <ChefHat className="h-3.5 w-3.5" />
              Interactive Example Business
            </GlassBadge>
            <GlassBadge>Strictly Isolated Sandbox</GlassBadge>
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
            Sweet Crumbs Bakery
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Explore an authentic, fully operational home-based artisan bakery in Chandigarh — complete with 6 bakery SKUs, 6 months of Smart Khata income &amp; expenses, pending customer receivables, low-stock alerts, Product Trial Lab batch, Invoices, Festival drafts, and Jarvis AI context.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Sample Catalog", value: "6 Artisan SKUs", sub: "Cakes, sourdough, cookies, hampers" },
              { label: "Ledger & Orders", value: "17 Khata · 5 Orders", sub: "Real receivables & stock movements" },
              { label: "Data Isolation", value: "Per-Visitor Sandbox", sub: "Zero impact on real user accounts" },
            ].map((item) => (
              <div key={item.label} className="nb-glass-subtle rounded-xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">{item.label}</div>
                <div className="mt-1 text-base font-semibold text-slate-100">{item.value}</div>
                <div className="mt-0.5 text-xs text-slate-400">{item.sub}</div>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <GlassButton size="lg" variant="primary" onClick={() => launchDemo(false)} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Launching Demo Workspace...
                </>
              ) : (
                <>
                  Explore Demo Business
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </GlassButton>

            <Link href="/signup">
              <GlassButton size="lg" variant="secondary">
                Start My Own Business
              </GlassButton>
            </Link>

            <Link href="/store/sweet-crumbs-bakery">
              <GlassButton size="lg" variant="ghost">
                <Store className="h-4 w-4" />
                Public Storefront
              </GlassButton>
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-slate-300" />
              Changes made inside Demo mode stay confined to your browser&apos;s demo sandbox.
            </span>
            <button
              type="button"
              onClick={() => launchDemo(true)}
              disabled={resetting}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {resetting ? "Resetting..." : "Reset My Demo Sandbox"}
            </button>
          </div>
        </GlassCard>
      </div>
    </AuroraBackground>
  );
}
