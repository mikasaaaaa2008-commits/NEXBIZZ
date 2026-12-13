"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Check, Copy, Download, ExternalLink } from "lucide-react";
import { GlassBadge, GlassButton, GlassCard } from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";

export default function BusinessAccountPage() {
  const { business } = useWorkspace();
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState({
    googleConfigured: false,
    appleConfigured: false,
    aiConfigured: false,
  });

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.providers) setStatus(d.providers);
      });
  }, []);

  const storefrontUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/store/${business.slug}`
      : `/store/${business.slug}`;

  const copyLink = async () => {
    await navigator.clipboard.writeText(storefrontUrl).catch(() => null);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">My Business Account</h1>
        <p className="text-xs text-slate-400">
          Business entity profile, public storefront link, subscription status, and connected services.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <GlassCard variant="elevated" className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                <Building2 className="h-5 w-5 text-slate-100" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-50">{business.name}</h2>
                <p className="text-xs text-slate-400">{business.category}</p>
              </div>
            </div>
            <GlassBadge tone={business.isDemo ? "info" : "positive"}>
              {business.isDemo ? "DEMO SANDBOX" : `${business.plan} PLAN`}
            </GlassBadge>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-2">
            <div>
              <div className="text-slate-400">Currency</div>
              <div className="mt-0.5 font-medium text-slate-100">{business.currency}</div>
            </div>
            <div>
              <div className="text-slate-400">Location</div>
              <div className="mt-0.5 font-medium text-slate-100">
                {[business.city, business.state].filter(Boolean).join(", ") || "Not set"}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Email</div>
              <div className="mt-0.5 font-medium text-slate-100">{business.email || "—"}</div>
            </div>
            <div>
              <div className="text-slate-400">GSTIN</div>
              <div className="mt-0.5 font-mono text-slate-100">{business.gstin || "Not added"}</div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Shareable Public Storefront Link
            </div>
            <div className="flex items-center justify-between gap-2">
              <code className="truncate text-xs text-slate-200">{storefrontUrl}</code>
              <div className="flex gap-1.5 shrink-0">
                <GlassButton size="sm" variant="secondary" onClick={copyLink}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </GlassButton>
                <Link href={`/store/${business.slug}`} target="_blank">
                  <GlassButton size="sm" variant="primary">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </GlassButton>
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/app/settings">
              <GlassButton size="sm" variant="secondary">Edit Business Details</GlassButton>
            </Link>
            <a href="/api/settings?export=1">
              <GlassButton size="sm" variant="secondary">
                <Download className="h-3.5 w-3.5" />
                Export All Data
              </GlassButton>
            </a>
          </div>
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-100">Integration &amp; Environment Status</h2>
          <p className="text-xs text-slate-400">
            Transparent status of external credentials configured in your server environment.
          </p>

          <div className="space-y-2.5 text-xs">
            {[
              { name: "Jarvis AI Model (Gemini / OpenAI)", ok: status.aiConfigured, env: "GEMINI_API_KEY or OPENAI_API_KEY" },
              { name: "Google OAuth Sign-In", ok: status.googleConfigured, env: "GOOGLE_CLIENT_ID / SECRET" },
              { name: "Apple Sign-In", ok: status.appleConfigured, env: "APPLE_CLIENT_ID / KEY_ID / PRIVATE_KEY" },
              { name: "Online Subscription Gateway", ok: false, env: "Requires Stripe or Razorpay integration" },
            ].map((row) => (
              <div
                key={row.name}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5"
              >
                <div>
                  <div className="font-medium text-slate-100">{row.name}</div>
                  <div className="text-[11px] text-slate-500">{row.env}</div>
                </div>
                <GlassBadge tone={row.ok ? "positive" : "warning"}>
                  {row.ok ? "Connected" : "Not Configured"}
                </GlassBadge>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
