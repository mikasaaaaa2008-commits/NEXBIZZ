"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, GraduationCap } from "lucide-react";
import { GlassBadge, GlassButton, GlassCard } from "@/components/glass/glass-primitives";

const LESSONS = [
  {
    slug: "financial-literacy",
    title: "1. Financial Literacy Foundations",
    duration: "5 min",
    summary: "Separate personal savings from business cashflow and understand gross vs net profit.",
    body: "Every healthy business begins with one rule: keep business money separate from personal money. Gross profit is Revenue minus direct product costs (COGS), whereas Net Profit subtracts rent, packaging, utilities, and marketing too. Tracking both inside Smart Khata reveals whether volume is actually earning money.",
    quizQ: "What stays after subtracting both direct product cost and operating expenses from revenue?",
    options: ["Gross Revenue", "Net Profit", "Pending Receivable"],
    correctIdx: 1,
  },
  {
    slug: "budgeting",
    title: "2. Practical Monthly Budgeting",
    duration: "6 min",
    summary: "Allocate revenue across inventory replenishment, fixed bills, tax reserves, and profit.",
    body: "Use a simple 50 / 25 / 15 / 10 split as a starting benchmark for product businesses: ~50% ingredients or stock, 25% operations & delivery, 15% taxes & emergency buffer, and 10%+ retained profit.",
    quizQ: "Why keep an operating reserve inside your monthly budget?",
    options: ["To absorb slow weeks or supplier price spikes", "To avoid recording invoices", "To hide discounts"],
    correctIdx: 0,
  },
  {
    slug: "accounting",
    title: "3. Smart Accounting & Ledgers",
    duration: "6 min",
    summary: "Track cash vs accrual receivables and reconcile supplier payables cleanly.",
    body: "Recording a sale isn't complete until cash actually settles. Always separate settled Income from pending Customer Receivables so you never overestimate cash on hand.",
    quizQ: "When a customer promises to pay next week, how should it be logged today?",
    options: ["Settled Cash Income", "Customer Receivable", "Expense"],
    correctIdx: 1,
  },
  {
    slug: "digital-payments",
    title: "4. Digital Payments & Reconciliation",
    duration: "4 min",
    summary: "Use UPI, bank transfers, and numbered receipts to cut payment delays.",
    body: "Send digital invoices with clear UPI/bank instructions and due dates. Pair every partial advance with an itemized receipt so disputes never happen.",
    quizQ: "Which habit speeds up pending B2B or event payments most reliably?",
    options: ["Sending numbered invoices with explicit due dates", "Waiting 60 days silently", "Skipping receipts"],
    correctIdx: 0,
  },
  {
    slug: "marketing",
    title: "5. Focused Local Marketing",
    duration: "6 min",
    summary: "Reach nearby buyers with storytelling, seasonal hooks, and clear CTAs.",
    body: "Local businesses win on trust and specificity. Highlight freshness, origin, and social proof rather than generic 'buy now' flyers.",
    quizQ: "What converts best for small local brands?",
    options: ["Authentic product story + clear ordering link", "Spamming non-consented contacts", "Hiding prices"],
    correctIdx: 0,
  },
  {
    slug: "inventory",
    title: "6. Inventory & Stock Discipline",
    duration: "5 min",
    summary: "Prevent stockouts on bestsellers without tying up cash in slow-moving SKUs.",
    body: "Set low-stock thresholds at ~1.5 weeks of typical demand. Audit slow movers monthly and bundle them before shelf life expires.",
    quizQ: "What happens if too much cash sits in slow-moving inventory?",
    options: ["Free cashflow shrinks", "Profit margins automatically double", "Suppliers pay you"],
    correctIdx: 0,
  },
  {
    slug: "pricing",
    title: "7. Confident Pricing Strategy",
    duration: "6 min",
    summary: "Factor packaging, wastage, labor, and platform fees into every unit price.",
    body: "Never price purely by doubling raw ingredients. Add packaging, delivery prep time, wastage buffer (5–8%), and desired margin — then test elasticity in the What-If Simulator.",
    quizQ: "What hidden cost do new home-based sellers often forget in unit pricing?",
    options: ["Packaging, wastage & prep time", "Only product name", "Storefront font"],
    correctIdx: 0,
  },
  {
    slug: "customer-relations",
    title: "8. Customer Relations & Retention",
    duration: "5 min",
    summary: "Turn one-time shoppers into repeat advocates through follow-ups and consent-based loyalty.",
    body: "Acquiring a new buyer costs 3–5x more than delighting an existing customer. Reward frequent tiers and ask for opt-in permission before promotional reminders.",
    quizQ: "Before sending a loyalty promotional reminder, what is mandatory?",
    options: ["Explicit customer marketing consent", "Guessing their address", "Discounting 90%"],
    correctIdx: 0,
  },
  {
    slug: "online-selling",
    title: "9. Online Selling & Storefront Conversion",
    duration: "5 min",
    summary: "Make browsing effortless with crisp photos, clear quantities, and rapid confirmation.",
    body: "Group items into 3–5 clear categories, display exact stock availability, and respond to storefront enquiries within 2 hours.",
    quizQ: "What builds instant confidence on a digital storefront?",
    options: ["Clear photos, transparent prices & availability", "Hidden pricing", "Broken links"],
    correctIdx: 0,
  },
  {
    slug: "social-media",
    title: "10. Consistent Social Media Presence",
    duration: "5 min",
    summary: "Plan festival waves early and link every post back to your storefront.",
    body: "Use Festival Planner to schedule prep 2–3 weeks ahead of Diwali, Holi, Eid, or Wedding season so your content and stock stay synchronized.",
    quizQ: "When should festive campaign prep typically begin?",
    options: ["2–3 weeks ahead of peak dates", "The night after the festival", "Never"],
    correctIdx: 0,
  },
];

export default function BusinessLearningAcademyPage() {
  const [progressMap, setProgressMap] = useState<Record<string, { completed: boolean; quizScore: number }>>({});
  const [activeSlug, setActiveSlug] = useState(LESSONS[0].slug);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizMsg, setQuizMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/academy");
    if (res.ok) {
      const d = await res.json();
      const map: Record<string, { completed: boolean; quizScore: number }> = {};
      for (const row of d.progress || []) {
        map[row.moduleSlug] = { completed: row.completed, quizScore: row.quizScore };
      }
      setProgressMap(map);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeLesson = LESSONS.find((l) => l.slug === activeSlug) || LESSONS[0];
  const completedCount = LESSONS.filter((l) => progressMap[l.slug]?.completed).length;

  const submitQuiz = async () => {
    if (selectedOption === null) return;
    const isRight = selectedOption === activeLesson.correctIdx;
    const score = isRight ? 100 : 50;
    await fetch("/api/academy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moduleSlug: activeLesson.slug,
        completed: isRight,
        quizScore: score,
      }),
    });
    setQuizMsg(
      isRight
        ? "Correct! Module marked completed and saved to your progress."
        : "Not quite — review the lesson summary and try the correct answer.",
    );
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Business Learning Academy</h1>
          <p className="text-xs text-slate-400">
            10 structured beginner-friendly lessons covering finances, pricing, inventory, and digital selling.
          </p>
        </div>
        <GlassBadge tone="positive">
          <GraduationCap className="h-3.5 w-3.5" />
          {completedCount} / {LESSONS.length} Completed
        </GlassBadge>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {LESSONS.map((l) => {
            const done = progressMap[l.slug]?.completed;
            return (
              <button
                key={l.slug}
                type="button"
                onClick={() => {
                  setActiveSlug(l.slug);
                  setSelectedOption(null);
                  setQuizMsg("");
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition cursor-pointer ${
                  activeSlug === l.slug
                    ? "border-slate-200/40 bg-white/10 text-white"
                    : "border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/5"
                }`}
              >
                <span className="font-medium pr-2">{l.title}</span>
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                ) : (
                  <span className="text-[10px] text-slate-500">{l.duration}</span>
                )}
              </button>
            );
          })}
        </div>

        <GlassCard variant="elevated" className="p-6 space-y-5 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h2 className="text-xl font-semibold text-slate-50">{activeLesson.title}</h2>
              <p className="text-xs text-slate-400">{activeLesson.summary}</p>
            </div>
            <GlassBadge>{activeLesson.duration}</GlassBadge>
          </div>

          <p className="text-sm leading-relaxed text-slate-200">{activeLesson.body}</p>

          <div className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Quick Check
            </div>
            <p className="text-sm text-slate-100">{activeLesson.quizQ}</p>
            <div className="space-y-2">
              {activeLesson.options.map((opt, idx) => (
                <label
                  key={opt}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-200 cursor-pointer hover:bg-white/[0.06]"
                >
                  <input
                    type="radio"
                    name="quiz"
                    checked={selectedOption === idx}
                    onChange={() => setSelectedOption(idx)}
                  />
                  {opt}
                </label>
              ))}
            </div>
            {quizMsg && <p className="text-xs text-emerald-200">{quizMsg}</p>}
            <GlassButton variant="primary" size="sm" onClick={submitQuiz} disabled={selectedOption === null}>
              Submit &amp; Complete Lesson
            </GlassButton>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
