"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, BellPlus, Gift, Plus, ShieldCheck } from "lucide-react";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
} from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";

interface Reward {
  id: string;
  title: string;
  pointsCost: number;
  description: string;
  redemptionsCount: number;
}

interface LoyaltyCustomer {
  id: string;
  name: string;
  phone: string;
  loyaltyPoints: number;
  loyaltyTier: string;
  marketingConsent: boolean;
  lastPurchaseAt: string | null;
  orders: { id: string; total: number }[];
}

export default function LoyaltyPage() {
  const { business } = useWorkspace();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [customers, setCustomers] = useState<LoyaltyCustomer[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [pointsCost, setPointsCost] = useState("250");
  const [description, setDescription] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/loyalty");
    if (res.ok) {
      const d = await res.json();
      setRewards(d.rewards || []);
      setCustomers(d.customers || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createReward = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/loyalty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_reward", title, pointsCost: Number(pointsCost), description }),
    });
    if (res.ok) {
      setModalOpen(false);
      setTitle("");
      setDescription("");
      await load();
    }
  };

  const toggleConsent = async (c: LoyaltyCustomer) => {
    await fetch(`/api/customers/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marketingConsent: !c.marketingConsent }),
    });
    await load();
  };

  const redeem = async (customerId: string, rewardId: string) => {
    setFeedbackMsg("");
    const res = await fetch("/api/loyalty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "redeem", customerId, rewardId }),
    });
    const d = await res.json();
    setFeedbackMsg(res.ok ? "Reward redeemed and points updated!" : d.error);
    await load();
  };

  const prepareReminder = async (customerId: string) => {
    setFeedbackMsg("");
    const res = await fetch("/api/loyalty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "prepare_reminder", customerId }),
    });
    const d = await res.json();
    setFeedbackMsg(
      res.ok ? `Reminder created: ${d.reminder.title}` : d.error,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Customer Loyalty System</h1>
          <p className="text-xs text-slate-400">
            Manage points, tiers, rewards, and consent-first reminders for {business.name}.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Reward
        </GlassButton>
      </div>

      <GlassCard variant="subtle" className="flex items-center gap-2.5 p-3.5 text-xs text-slate-300">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
        <span>
          NEXBIZ strictly enforces customer consent: marketing or reward reminders are blocked unless the customer has opted in.
        </span>
      </GlassCard>

      {feedbackMsg && (
        <div className="rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs text-slate-200">
          {feedbackMsg}
        </div>
      )}

      {/* Rewards Catalog */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rewards.map((r) => (
          <GlassCard key={r.id} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <Gift className="h-4 w-4 text-slate-300" />
              <GlassBadge tone="info">{r.pointsCost} pts</GlassBadge>
            </div>
            <h2 className="text-sm font-semibold text-slate-100">{r.title}</h2>
            <p className="text-xs text-slate-400">{r.description}</p>
            <div className="pt-2 text-[11px] text-slate-500">Redeemed {r.redemptionsCount} times</div>
          </GlassCard>
        ))}
      </div>

      {/* Customer Loyalty Leaderboard */}
      <GlassCard className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-sm font-semibold text-slate-100">
          <Award className="h-4 w-4 text-slate-300" />
          Customer Points, Tiers &amp; Consent
        </div>
        <div className="divide-y divide-white/5">
          {customers.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-100">{c.name}</span>
                  <GlassBadge tone={c.loyaltyTier === "PLATINUM" || c.loyaltyTier === "GOLD" ? "positive" : "neutral"}>
                    {c.loyaltyTier}
                  </GlassBadge>
                  <GlassBadge tone={c.marketingConsent ? "positive" : "warning"}>
                    {c.marketingConsent ? "Consented" : "No Marketing Consent"}
                  </GlassBadge>
                </div>
                <div className="mt-1 text-slate-400">
                  {c.loyaltyPoints} points · {c.orders.length} orders
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <GlassButton size="sm" variant="ghost" onClick={() => toggleConsent(c)}>
                  {c.marketingConsent ? "Revoke Consent" : "Mark Consented"}
                </GlassButton>
                {rewards[0] && (
                  <GlassButton
                    size="sm"
                    variant="secondary"
                    onClick={() => redeem(c.id, rewards[0].id)}
                  >
                    Redeem ({rewards[0].pointsCost} pts)
                  </GlassButton>
                )}
                <GlassButton size="sm" variant="secondary" onClick={() => prepareReminder(c.id)}>
                  <BellPlus className="h-3.5 w-3.5" />
                  Reward Reminder
                </GlassButton>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Loyalty Reward">
        <form onSubmit={createReward} className="space-y-3.5">
          <GlassInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Reward title" required />
          <GlassInput type="number" value={pointsCost} onChange={(e) => setPointsCost(e.target.value)} placeholder="Points cost" required />
          <GlassInput value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Terms or description" />
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit" variant="primary">Save Reward</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
