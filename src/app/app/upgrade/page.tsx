"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, Crown } from "lucide-react";
import { GlassBadge, GlassButton, GlassCard, GlassModal } from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";

const COMPARISON_ROWS = [
  { feature: "Executive Dashboard & Date Filters", free: true, pro: true },
  { feature: "Smart Khata (Income, Expenses, Receivables, Payables)", free: true, pro: true },
  { feature: "My Online Store & Shareable Storefront", free: true, pro: true },
  { feature: "Inventory & Stock Valuation + Auto-Deduction", free: true, pro: true },
  { feature: "Customer Insights & Smart Invoices (PDF)", free: true, pro: true },
  { feature: "Basic Reports & Limited Jarvis Usage", free: true, pro: true },
  { feature: "Extended Jarvis AI & Voice Sessions", free: false, pro: true },
  { feature: "Competitor Market Insights", free: false, pro: true },
  { feature: "Ads & Promotions + Festival Planner", free: false, pro: true },
  { feature: "Customer Loyalty System & Tier Rewards", free: false, pro: true },
  { feature: "Business Learning Academy", free: false, pro: true },
  { feature: "What-If Business Simulator & Trial Lab", free: false, pro: true },
  { feature: "Full 10-Report PDF/Excel Export Suite", free: false, pro: true },
];

export default function UpgradeToProPage() {
  const { business } = useWorkspace();
  const [gatewayModal, setGatewayModal] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Upgrade to NEXBIZ Pro</h1>
          <p className="text-xs text-slate-400">
            Transparent Free vs Pro comparison. Current workspace plan:{" "}
            <strong className="text-slate-200">{business.plan}</strong>.
          </p>
        </div>
        <GlassBadge tone="info">
          <Crown className="h-3.5 w-3.5" />
          {business.isDemo ? "Demo includes Pro Preview" : `Active: ${business.plan}`}
        </GlassBadge>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-100">Free</h2>
            <span className="font-mono text-2xl font-semibold">₹0 / mo</span>
          </div>
          <p className="text-xs text-slate-400">
            Everything required to run daily operations cleanly for a local shop or solo entrepreneur.
          </p>
          <div className="text-xs text-slate-300">
            Includes Dashboard, Smart Khata, Online Storefront, Inventory, Customer Insights, Invoices, and Basic Reports.
          </div>
        </GlassCard>

        <GlassCard variant="elevated" className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-slate-200" />
              <h2 className="text-xl font-semibold text-slate-50">NEXBIZ Pro</h2>
            </div>
            <span className="font-mono text-2xl font-semibold text-slate-50">₹799 / mo</span>
          </div>
          <p className="text-xs text-slate-300">
            Full AI reasoning, What-If Simulator, Competitor Radar, Loyalty Tiers, Academy, and complete PDF/Excel reporting.
          </p>
          <div className="flex flex-wrap gap-2">
            <GlassButton variant="primary" onClick={() => setGatewayModal(true)}>
              Upgrade to Pro
            </GlassButton>
            <Link href="/demo">
              <GlassButton variant="secondary">Explore Pro in Sweet Crumbs Demo</GlassButton>
            </Link>
          </div>
        </GlassCard>
      </div>

      {/* Comparison Table */}
      <GlassCard className="overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 bg-white/[0.03] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Capability</th>
              <th className="px-4 py-3 text-center">Free</th>
              <th className="px-4 py-3 text-center">Pro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {COMPARISON_ROWS.map((row) => (
              <tr key={row.feature}>
                <td className="px-4 py-3 text-slate-200">{row.feature}</td>
                <td className="px-4 py-3 text-center">
                  {row.free ? <Check className="mx-auto h-4 w-4 text-slate-300" /> : <span className="text-slate-600">—</span>}
                </td>
                <td className="px-4 py-3 text-center">
                  <Check className="mx-auto h-4 w-4 text-emerald-300" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>

      <GlassModal
        open={gatewayModal}
        onClose={() => setGatewayModal(false)}
        title="Payment Provider Setup Required"
        subtitle="Honest billing disclosure"
      >
        <div className="space-y-4 text-xs text-slate-300">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-amber-100">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p>
              No payment gateway (Stripe or Razorpay) is configured in this environment, so NEXBIZ does not pretend a subscription charge succeeded.
            </p>
          </div>
          <p>
            To enable real commercial billing, connect Stripe Checkout or Razorpay Subscriptions webhooks to verify payments server-side before upgrading <code>Business.plan</code> to <code>PRO</code>.
          </p>
          <div className="flex justify-end gap-2">
            <GlassButton size="sm" variant="primary" onClick={() => setGatewayModal(false)}>
              Understood
            </GlassButton>
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
