"use client";

import React, { useState } from "react";
import { CalendarHeart, CheckCircle2, Sparkles } from "lucide-react";
import { GlassBadge, GlassButton, GlassCard } from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";

const FESTIVALS = [
  {
    name: "Diwali",
    window: "Oct – Nov Peak Gifting",
    bundleIdea: "Signature Illuminated Gift Box + Early-Bird Corporate Bulk Tiers",
    promoCopy: "Celebrate light & craftsmanship — reserve curated festive hampers with custom greeting sleeves.",
    reminderDays: 21,
  },
  {
    name: "Holi",
    window: "March Spring Celebration",
    bundleIdea: "Colorful Party Box, Gujiya / Snack Combos & Weekend Family Packs",
    promoCopy: "Brighten every gathering with fresh small-batch treats and festive combo pricing.",
    reminderDays: 14,
  },
  {
    name: "Raksha Bandhan",
    window: "August Sibling Gifting",
    bundleIdea: "Compact Keepsake Hamper + Handcrafted Gift Card Add-on",
    promoCopy: "Thoughtful keepsakes packed ready to ship or hand-deliver for Rakhi.",
    reminderDays: 14,
  },
  {
    name: "Eid",
    window: "Eid-ul-Fitr & Eid-ul-Adha",
    bundleIdea: "Deluxe Sharing Platter / Family Dessert Box & Evening Host Packs",
    promoCopy: "Share warmth with curated Eid boxes crafted fresh for family feasts and gifting.",
    reminderDays: 14,
  },
  {
    name: "Christmas",
    window: "Late December Holidays",
    bundleIdea: "Heritage Plum Loaf, Secret Santa Mini Boxes & Winter Hampers",
    promoCopy: "Winter classics & Secret Santa hampers available for pre-order now.",
    reminderDays: 18,
  },
  {
    name: "Navratri",
    window: "9-Night Festive Season",
    bundleIdea: "Fasting-Friendly Specials, Ethnic Lookbook Bundles & 9-Day Value Packs",
    promoCopy: "Nine nights of celebration — explore special Navratri collections & family packs.",
    reminderDays: 15,
  },
  {
    name: "Independence Day",
    window: "August 15 Long Weekend",
    bundleIdea: "Tricolor Theme Editions, Local Artisan Spotlight & Weekend Flash Bundles",
    promoCopy: "Proudly handcrafted locally — enjoy Independence weekend specials across our catalog.",
    reminderDays: 10,
  },
  {
    name: "Wedding Season",
    window: "Nov – Feb & Apr – May",
    bundleIdea: "Mehendi Favor Boxes, Trousseau Hampers & Bulk Invitee Kits",
    promoCopy: "Custom wedding favors & celebration packages tailored to your guest count.",
    reminderDays: 30,
  },
];

export default function FestivalPlannerPage() {
  const { business } = useWorkspace();
  const [savedFestival, setSavedFestival] = useState<string | null>(null);

  const createDraft = async (fest: (typeof FESTIVALS)[number]) => {
    const res = await fetch("/api/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${fest.name} Campaign — ${business.name}`,
        channel: "INSTAGRAM",
        festival: fest.name,
        headline: `${fest.name} Special: ${fest.bundleIdea.split("+")[0].trim()}`,
        caption: fest.promoCopy,
        bannerTheme: "midnight",
        targetAudience: `${business.city || "Local"} families & gift buyers`,
        budget: 2000,
      }),
    });
    if (res.ok) {
      await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Prep ${fest.name} inventory & publish campaign draft (${fest.reminderDays}d lead time)`,
          category: "Festival Planner",
        }),
      });
      setSavedFestival(fest.name);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">Festival Planner</h1>
        <p className="text-xs text-slate-400">
          Indian &amp; regional seasonal playbooks with product ideas, reminders, and one-click campaign draft creation.
        </p>
      </div>

      {savedFestival && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-100">
          <CheckCircle2 className="h-4 w-4" />
          Created a {savedFestival} draft in Ads &amp; Promotions and added a prep reminder!
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {FESTIVALS.map((f) => (
          <GlassCard key={f.name} className="flex flex-col justify-between p-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarHeart className="h-4 w-4 text-slate-300" />
                  <h2 className="text-lg font-semibold text-slate-100">{f.name}</h2>
                </div>
                <GlassBadge>{f.window}</GlassBadge>
              </div>
              <div className="text-xs">
                <span className="text-slate-400">Bundle Idea: </span>
                <span className="text-slate-200">{f.bundleIdea}</span>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-300">
                &ldquo;{f.promoCopy}&rdquo;
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-[11px] text-slate-400">Start prep {f.reminderDays} days prior</span>
              <GlassButton size="sm" variant="primary" onClick={() => createDraft(f)}>
                <Sparkles className="h-3.5 w-3.5" />
                Create Draft &amp; Reminder
              </GlassButton>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
