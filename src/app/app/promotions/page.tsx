"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, Megaphone, Plus, Sparkles, Trash2 } from "lucide-react";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassSelect,
  GlassTextarea,
} from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency, formatDate } from "@/lib/utils";

interface CampaignDraft {
  id: string;
  title: string;
  channel: string;
  festival: string;
  headline: string;
  caption: string;
  bannerTheme: string;
  targetAudience: string;
  budget: number;
  scheduledDate: string | null;
  status: string;
}

export default function PromotionsPage() {
  const { business } = useWorkspace();
  const [drafts, setDrafts] = useState<CampaignDraft[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState("INSTAGRAM");
  const [festival, setFestival] = useState("");
  const [headline, setHeadline] = useState("");
  const [caption, setCaption] = useState("");
  const [bannerTheme, setBannerTheme] = useState("midnight");
  const [targetAudience, setTargetAudience] = useState("");
  const [budget, setBudget] = useState("1500");
  const [scheduledDate, setScheduledDate] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/promotions");
    if (res.ok) setDrafts((await res.json()).drafts || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const fillTemplate = () => {
    setTitle(`${business.name} Weekend Spotlight`);
    setHeadline(`Freshly Crafted at ${business.name}`);
    setCaption(
      `Discover signature bestsellers from ${business.name}${business.city ? ` in ${business.city}` : ""}. Limited small-batch slots available this week — reserve directly through our online storefront.`,
    );
    setTargetAudience(`Local buyers within 12 km interested in ${business.category}`);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        channel,
        festival,
        headline,
        caption,
        bannerTheme,
        targetAudience,
        budget: Number(budget || 0),
        scheduledDate: scheduledDate || undefined,
      }),
    });
    if (res.ok) {
      setModalOpen(false);
      setTitle("");
      setHeadline("");
      setCaption("");
      await load();
    }
  };

  const remove = async (id: string) => {
    await fetch(`/api/promotions?id=${id}`, { method: "DELETE" });
    await load();
  };

  const cur = business.currency;
  const totalBudget = drafts.reduce((s, d) => s + d.budget, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Ads &amp; Promotions</h1>
          <p className="text-xs text-slate-400">
            Plan marketing ideas, social captions, banner previews, audience notes, and campaign drafts.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          New Campaign Draft
        </GlassButton>
      </div>

      <GlassCard variant="subtle" className="p-4 text-xs text-slate-300">
        <strong>Channel Transparency:</strong> Drafts and campaign calendars save inside your NEXBIZ workspace. External ad publishing &amp; live impression tracking only activate when you connect an external ad platform integration.
      </GlassCard>

      <div className="grid gap-3.5 sm:grid-cols-3">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Campaign Drafts</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">{drafts.length}</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Planned Promo Budget</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">
            {formatCurrency(totalBudget, cur)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Channels Covered</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">
            {new Set(drafts.map((d) => d.channel)).size}
          </div>
        </GlassCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {drafts.map((d) => (
          <GlassCard key={d.id} className="flex flex-col justify-between p-5 space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <GlassBadge tone="info">{d.channel}</GlassBadge>
                    {d.festival && <GlassBadge tone="warning">{d.festival}</GlassBadge>}
                    <GlassBadge>{d.status}</GlassBadge>
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-slate-100">{d.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => remove(d.id)}
                  aria-label="Delete draft"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Promotional Banner Preview Card */}
              <div
                className={`rounded-xl border border-white/15 p-4 ${
                  d.bannerTheme === "midnight"
                    ? "bg-gradient-to-br from-[#132036] to-[#080b12]"
                    : "bg-gradient-to-br from-[#1c212b] to-[#0a0c10]"
                }`}
              >
                <div className="text-[10px] uppercase tracking-[0.2em] text-slate-400">
                  {business.name} · Banner Preview
                </div>
                <div className="mt-1 text-lg font-semibold text-slate-50">{d.headline}</div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{d.caption}</p>
              </div>

              <div className="grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
                <div>
                  <span className="text-slate-500">Target Audience:</span>{" "}
                  <span className="text-slate-300">{d.targetAudience || "General local buyers"}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    {d.scheduledDate ? formatDate(d.scheduledDate) : "Unscheduled"} · Budget{" "}
                    {formatCurrency(d.budget, cur)}
                  </span>
                </div>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Campaign Draft"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="flex justify-end">
            <GlassButton type="button" size="sm" variant="secondary" onClick={fillTemplate}>
              <Sparkles className="h-3.5 w-3.5" />
              Auto-Fill Copy Idea
            </GlassButton>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <GlassInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Campaign Title" required />
            <GlassSelect value={channel} onChange={(e) => setChannel(e.target.value)}>
              <option value="INSTAGRAM">Instagram</option>
              <option value="WHATSAPP">WhatsApp Broadcast (Opted-in)</option>
              <option value="FACEBOOK">Facebook</option>
              <option value="GOOGLE">Google Business Profile</option>
              <option value="LOCAL">Local Flyers / Posters</option>
            </GlassSelect>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <GlassInput value={festival} onChange={(e) => setFestival(e.target.value)} placeholder="Festival (optional)" />
            <GlassInput type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Budget" />
            <GlassInput type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
          </div>
          <GlassInput value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Promotional Banner Headline" required />
          <GlassTextarea rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Ad copy / social media caption" required />
          <div className="grid grid-cols-2 gap-3">
            <GlassInput value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} placeholder="Target audience notes" />
            <GlassSelect value={bannerTheme} onChange={(e) => setBannerTheme(e.target.value)}>
              <option value="midnight">Midnight Blue Theme</option>
              <option value="graphite">Smoked Graphite Theme</option>
            </GlassSelect>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary">
              <Megaphone className="h-3.5 w-3.5" />
              Save Draft
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
