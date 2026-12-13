"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Radar, Trash2 } from "lucide-react";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassTextarea,
} from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency, formatDate } from "@/lib/utils";

interface CompetitorItem {
  id: string;
  competitorName: string;
  category: string;
  productName: string;
  publicPrice: number;
  promotionNote: string;
  positioning: string;
  sourceUrl: string;
  observedAt: string;
  opportunityNote: string;
}

export default function CompetitorsPage() {
  const { business } = useWorkspace();
  const [insights, setInsights] = useState<CompetitorItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [competitorName, setCompetitorName] = useState("");
  const [category, setCategory] = useState("");
  const [productName, setProductName] = useState("");
  const [publicPrice, setPublicPrice] = useState("");
  const [promotionNote, setPromotionNote] = useState("");
  const [positioning, setPositioning] = useState("Mid-market");
  const [sourceUrl, setSourceUrl] = useState("");
  const [opportunityNote, setOpportunityNote] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/competitors");
    if (res.ok) setInsights((await res.json()).insights || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createInsight = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/competitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        competitorName,
        category,
        productName,
        publicPrice: Number(publicPrice),
        promotionNote,
        positioning,
        sourceUrl,
        opportunityNote,
      }),
    });
    if (res.ok) {
      setModalOpen(false);
      setCompetitorName("");
      setProductName("");
      setPublicPrice("");
      await load();
    }
  };

  const remove = async (id: string) => {
    await fetch(`/api/competitors?id=${id}`, { method: "DELETE" });
    await load();
  };

  const cur = business.currency;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Competitor Market Insights</h1>
          <p className="text-xs text-slate-400">
            Track publicly visible competitor prices, categories, promotions, and positioning with sources &amp; dates.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Log Public Observation
        </GlassButton>
      </div>

      <GlassCard variant="subtle" className="p-3.5 text-xs text-slate-300">
        <strong>Transparency Note:</strong> NEXBIZ logs publicly observable pricing and promotional snapshots you record with timestamps and sources — it never claims to access private competitor data or scrape restricted accounts.
      </GlassCard>

      <div className="grid gap-4 md:grid-cols-2">
        {insights.map((item) => (
          <GlassCard key={item.id} className="p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Radar className="h-4 w-4 text-slate-300" />
                  <span className="text-sm font-semibold text-slate-100">{item.competitorName}</span>
                  <GlassBadge>{item.positioning}</GlassBadge>
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  {item.category} · Observed {formatDate(item.observedAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => remove(item.id)}
                aria-label="Delete insight"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-slate-200">{item.productName}</span>
              <span className="font-mono text-sm font-semibold text-slate-50">
                {formatCurrency(item.publicPrice, cur)}
              </span>
            </div>

            {item.promotionNote && (
              <div className="text-xs text-slate-300">
                <strong className="text-slate-400">Public Promo:</strong> {item.promotionNote}
              </div>
            )}
            {item.opportunityNote && (
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3 text-xs text-emerald-100">
                <strong>Opportunity:</strong> {item.opportunityNote}
              </div>
            )}
            {item.sourceUrl && (
              <div className="truncate text-[11px] text-slate-500">Source: {item.sourceUrl}</div>
            )}
          </GlassCard>
        ))}
      </div>

      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Public Competitor Observation">
        <form onSubmit={createInsight} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <GlassInput value={competitorName} onChange={(e) => setCompetitorName(e.target.value)} placeholder="Competitor Name" required />
            <GlassInput value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <GlassInput value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="Observed Product" required />
            <GlassInput type="number" step="0.01" value={publicPrice} onChange={(e) => setPublicPrice(e.target.value)} placeholder="Public Price" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <GlassInput value={positioning} onChange={(e) => setPositioning(e.target.value)} placeholder="Positioning (e.g. Boutique)" />
            <GlassInput value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="Public URL / Menu Source" />
          </div>
          <GlassInput value={promotionNote} onChange={(e) => setPromotionNote(e.target.value)} placeholder="Public Promotion Observed" />
          <GlassTextarea rows={2} value={opportunityNote} onChange={(e) => setOpportunityNote(e.target.value)} placeholder="How can your business differentiate?" />
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit" variant="primary">Save Observation</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
