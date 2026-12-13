"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
} from "@/components/glass/glass-primitives";
import { HorizontalBarList } from "@/components/charts/svg-charts";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency, formatDate } from "@/lib/utils";

interface EnrichedCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  notes: string;
  loyaltyPoints: number;
  loyaltyTier: string;
  marketingConsent: boolean;
  totalSpent: number;
  orderCount: number;
  aov: number;
  segment: "FREQUENT" | "RETURNING" | "INACTIVE" | "NEW";
  lastPurchaseAt: string | null;
}

export default function CustomerInsightsPage() {
  const { business } = useWorkspace();
  const [customers, setCustomers] = useState<EnrichedCustomer[]>([]);
  const [popular, setPopular] = useState<{ name: string; soldQty: number; revenue: number }[]>([]);
  const [slow, setSlow] = useState<{ name: string; soldQty: number; revenue: number }[]>([]);
  const [segmentFilter, setSegmentFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [consent, setConsent] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/customers");
    if (res.ok) {
      const d = await res.json();
      setCustomers(d.customers || []);
      setPopular(d.popularProducts || []);
      setSlow(d.slowMovingProducts || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, city, marketingConsent: consent }),
    });
    if (res.ok) {
      setModalOpen(false);
      setName("");
      setEmail("");
      setPhone("");
      setCity("");
      await load();
    }
  };

  const cur = business.currency;
  const filtered = customers.filter(
    (c) => segmentFilter === "ALL" || c.segment === segmentFilter,
  );
  const avgOrderValue =
    customers.length > 0
      ? customers.reduce((s, c) => s + c.aov, 0) / Math.max(1, customers.filter((c) => c.orderCount > 0).length)
      : 0;
  const repeatCount = customers.filter(
    (c) => c.segment === "RETURNING" || c.segment === "FREQUENT",
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Customer Insights</h1>
          <p className="text-xs text-slate-400">
            Analyze new, returning, and frequent buyers, AOV, buying frequency, and product velocity.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Customer
        </GlassButton>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Total Customers</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">{customers.length}</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Returning &amp; Frequent</div>
          <div className="mt-1.5 text-2xl font-semibold text-emerald-200">{repeatCount}</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Average Order Value (AOV)</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">
            {formatCurrency(avgOrderValue, cur)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Retention Rate</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">
            {customers.length ? `${Math.round((repeatCount / customers.length) * 100)}%` : "0%"}
          </div>
        </GlassCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <GlassCard className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">Popular Products</h2>
          <HorizontalBarList
            items={popular.map((p) => ({
              label: p.name,
              value: Math.round(p.revenue),
              sub: `${p.soldQty} units ordered`,
            }))}
            currency={cur}
          />
        </GlassCard>
        <GlassCard className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">Slow-Moving Products</h2>
          <HorizontalBarList
            items={slow.map((p) => ({
              label: p.name,
              value: Math.round(p.revenue),
              sub: `${p.soldQty} units ordered`,
            }))}
            currency={cur}
          />
        </GlassCard>
      </div>

      <div className="flex flex-wrap gap-2">
        {["ALL", "NEW", "RETURNING", "FREQUENT", "INACTIVE"].map((seg) => (
          <button
            key={seg}
            type="button"
            onClick={() => setSegmentFilter(seg)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
              segmentFilter === seg ? "bg-slate-200 text-slate-950" : "border border-white/10 text-slate-300"
            }`}
          >
            {seg}
          </button>
        ))}
      </div>

      <GlassCard className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-sm font-semibold text-slate-100">
          <Users className="h-4 w-4 text-slate-300" />
          Customer Directory &amp; Behaviour
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.03] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Segment</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">AOV</th>
                <th className="px-4 py-3">Last Purchase</th>
                <th className="px-4 py-3 text-right">Lifetime Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-100">{c.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {[c.city, c.phone].filter(Boolean).join(" · ") || "No contact details"}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <GlassBadge
                      tone={
                        c.segment === "FREQUENT"
                          ? "positive"
                          : c.segment === "INACTIVE"
                            ? "warning"
                            : "info"
                      }
                    >
                      {c.segment}
                    </GlassBadge>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-200">{c.orderCount}</td>
                  <td className="px-4 py-3 font-mono text-slate-300">{formatCurrency(c.aov, cur)}</td>
                  <td className="px-4 py-3 text-slate-400">
                    {c.lastPurchaseAt ? formatDate(c.lastPurchaseAt) : "Never"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-slate-100">
                    {formatCurrency(c.totalSpent, cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Customer">
        <form onSubmit={handleAdd} className="space-y-3.5">
          <GlassInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer Name" required />
          <div className="grid grid-cols-2 gap-3">
            <GlassInput value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" />
            <GlassInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          </div>
          <GlassInput value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            Customer granted marketing &amp; reward reminder consent
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary">
              Save Customer
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
