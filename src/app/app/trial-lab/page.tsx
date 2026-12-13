"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FlaskConical, MessageSquarePlus, Plus, Rocket, ShoppingBag } from "lucide-react";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassTextarea,
} from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency, safeJsonParse } from "@/lib/utils";

interface TrialFeedback {
  customer: string;
  rating: number;
  comment: string;
}

interface TrialProduct {
  id: string;
  name: string;
  category: string;
  description: string;
  trialQuantity: number;
  trialPrice: number;
  durationDays: number;
  status: string;
  enquiriesCount: number;
  trialOrdersCount: number;
  avgRating: number;
  feedbackJson: string;
}

export default function TrialLabPage() {
  const { business } = useWorkspace();
  const [trials, setTrials] = useState<TrialProduct[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [feedbackTrialId, setFeedbackTrialId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Experimental Launch");
  const [description, setDescription] = useState("");
  const [trialQuantity, setTrialQuantity] = useState("20");
  const [trialPrice, setTrialPrice] = useState("");
  const [durationDays, setDurationDays] = useState("14");

  const [fbCustomer, setFbCustomer] = useState("");
  const [fbRating, setFbRating] = useState("5");
  const [fbComment, setFbComment] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/trial-lab");
    if (res.ok) setTrials((await res.json()).trials || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/trial-lab", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category,
        description,
        trialQuantity: Number(trialQuantity),
        trialPrice: Number(trialPrice),
        durationDays: Number(durationDays),
      }),
    });
    if (res.ok) {
      setModalOpen(false);
      setName("");
      setTrialPrice("");
      setDescription("");
      await load();
    }
  };

  const patchTrial = async (id: string, action: string, extra?: Record<string, unknown>) => {
    setStatusMsg("");
    const res = await fetch("/api/trial-lab", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, ...extra }),
    });
    const d = await res.json();
    if (!res.ok) setStatusMsg(d.error || "Update failed");
    else if (action === "promote_to_catalog") {
      setStatusMsg("Graduated trial product into your live Online Store catalog!");
    }
    await load();
  };

  const cur = business.currency;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Product Trial Lab</h1>
          <p className="text-xs text-slate-400">
            Test new products with limited batches before full launch. Trial orders &amp; enquiries stay isolated from confirmed sales.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          New Trial Product
        </GlassButton>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-slate-300/20 bg-white/5 px-4 py-2.5 text-xs text-slate-200">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {trials.map((t) => {
          const feedback = safeJsonParse<TrialFeedback[]>(t.feedbackJson, []);
          const sellThrough = t.trialQuantity > 0 ? Math.round((t.trialOrdersCount / t.trialQuantity) * 100) : 0;
          const conv = t.enquiriesCount > 0 ? Math.round((t.trialOrdersCount / t.enquiriesCount) * 100) : 0;
          const recommendation =
            t.avgRating >= 4.2 && sellThrough >= 50
              ? "Strong Go-Live Signal: Demand & rating justify promoting to your main catalog."
              : t.enquiriesCount < 5
                ? "Gather more test enquiries before scaling inventory."
                : "Promising test — iterate packaging or price before full rollout.";

          return (
            <GlassCard key={t.id} className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-slate-300" />
                    <GlassBadge tone={t.status === "LAUNCHED" ? "positive" : "info"}>
                      {t.status}
                    </GlassBadge>
                    <span className="text-xs text-slate-400">{t.durationDays}-day test</span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-slate-100">{t.name}</h2>
                  <p className="mt-1 text-xs text-slate-400">{t.description}</p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-slate-50">
                    {formatCurrency(t.trialPrice, cur)}
                  </div>
                  <div className="text-[11px] text-slate-400">Batch: {t.trialQuantity} units</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="nb-glass-subtle rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">Enquiries</div>
                  <div className="text-base font-semibold text-slate-100">{t.enquiriesCount}</div>
                </div>
                <div className="nb-glass-subtle rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">Trial Orders</div>
                  <div className="text-base font-semibold text-slate-100">{t.trialOrdersCount}</div>
                </div>
                <div className="nb-glass-subtle rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">Conversion</div>
                  <div className="text-base font-semibold text-slate-100">{conv}%</div>
                </div>
                <div className="nb-glass-subtle rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">Avg Rating</div>
                  <div className="text-base font-semibold text-amber-200">{t.avgRating || "—"} ★</div>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/35 p-3 text-xs text-slate-300">
                <strong className="text-slate-100">Readiness Analysis:</strong> {recommendation}
              </div>

              {feedback.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Customer Trial Feedback ({feedback.length})
                  </div>
                  {feedback.slice(0, 3).map((fb, i) => (
                    <div key={i} className="rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-xs">
                      <span className="font-medium text-slate-200">{fb.customer}</span>{" "}
                      <span className="text-amber-200">({fb.rating}★)</span>: {fb.comment}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3">
                <GlassButton size="sm" variant="secondary" onClick={() => patchTrial(t.id, "log_enquiry")}>
                  +1 Enquiry
                </GlassButton>
                <GlassButton size="sm" variant="secondary" onClick={() => patchTrial(t.id, "log_trial_order")}>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  +1 Trial Order
                </GlassButton>
                <GlassButton size="sm" variant="secondary" onClick={() => setFeedbackTrialId(t.id)}>
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Add Feedback
                </GlassButton>
                {t.status !== "LAUNCHED" && (
                  <GlassButton
                    size="sm"
                    variant="primary"
                    onClick={() => patchTrial(t.id, "promote_to_catalog")}
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    Graduate to Store
                  </GlassButton>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>

      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title="Launch New Trial Batch">
        <form onSubmit={createTrial} className="space-y-3.5">
          <GlassInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Trial Product Name" required />
          <div className="grid grid-cols-3 gap-3">
            <GlassInput type="number" step="0.01" value={trialPrice} onChange={(e) => setTrialPrice(e.target.value)} placeholder="Trial Price" required />
            <GlassInput type="number" value={trialQuantity} onChange={(e) => setTrialQuantity(e.target.value)} placeholder="Batch Qty" />
            <GlassInput type="number" value={durationDays} onChange={(e) => setDurationDays(e.target.value)} placeholder="Days" />
          </div>
          <GlassInput value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" />
          <GlassTextarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Hypothesis or notes" />
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit" variant="primary">Create Trial</GlassButton>
          </div>
        </form>
      </GlassModal>

      <GlassModal open={Boolean(feedbackTrialId)} onClose={() => setFeedbackTrialId(null)} title="Record Trial Feedback">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!feedbackTrialId) return;
            await patchTrial(feedbackTrialId, "add_feedback", {
              customer: fbCustomer || "Customer",
              rating: Number(fbRating),
              comment: fbComment,
            });
            setFeedbackTrialId(null);
            setFbComment("");
            setFbCustomer("");
          }}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-2 gap-3">
            <GlassInput value={fbCustomer} onChange={(e) => setFbCustomer(e.target.value)} placeholder="Customer Name" />
            <GlassInput type="number" min={1} max={5} value={fbRating} onChange={(e) => setFbRating(e.target.value)} placeholder="Rating 1-5" />
          </div>
          <GlassTextarea rows={3} value={fbComment} onChange={(e) => setFbComment(e.target.value)} placeholder="What did they think?" required />
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setFeedbackTrialId(null)}>Cancel</GlassButton>
            <GlassButton type="submit" variant="primary">Save Feedback</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
