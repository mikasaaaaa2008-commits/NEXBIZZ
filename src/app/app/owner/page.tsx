"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Plus, ShieldCheck, UserCheck } from "lucide-react";
import { GlassBadge, GlassButton, GlassCard, GlassInput } from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatDate } from "@/lib/utils";

interface Reminder {
  id: string;
  title: string;
  category: string;
  dueDate: string | null;
  isDone: boolean;
  createdBy: string;
}

export default function BusinessOwnerPage() {
  const { user, business } = useWorkspace();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [title, setTitle] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/reminders");
    if (res.ok) setReminders((await res.json()).reminders || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, category: "Owner Task" }),
    });
    if (res.ok) {
      setTitle("");
      await load();
    }
  };

  const toggleDone = async (r: Reminder) => {
    await fetch("/api/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: r.id, isDone: !r.isDone }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">Business Owner</h1>
        <p className="text-xs text-slate-400">
          Owner identity, security posture, and personal executive action reminders.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <GlassCard variant="elevated" className="p-6 space-y-4 lg:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
              <UserCheck className="h-6 w-6 text-slate-100" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-50">{user.name}</h2>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-4 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Role</span>
              <GlassBadge>{user.role}</GlassBadge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Primary Business</span>
              <span className="text-slate-200">{business.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Auth Provider</span>
              <span className="capitalize text-slate-200">{user.authProvider}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Language</span>
              <span className="uppercase text-slate-200">{user.preferredLang}</span>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-3 text-xs text-emerald-100 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Business-level isolation enforced: every API query scopes strictly to <strong>{business.name}</strong>.
            </span>
          </div>

          <Link href="/app/settings" className="block">
            <GlassButton variant="secondary" size="sm" className="w-full">
              Edit Owner Profile &amp; Security
            </GlassButton>
          </Link>
        </GlassCard>

        <GlassCard className="p-6 space-y-4 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-100">Owner Reminders &amp; Follow-ups</h2>

          <form onSubmit={addReminder} className="flex gap-2">
            <GlassInput
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add an action reminder (or ask Jarvis to create one)..."
            />
            <GlassButton type="submit" variant="primary" size="sm">
              <Plus className="h-4 w-4" />
              Add
            </GlassButton>
          </form>

          <div className="space-y-2">
            {reminders.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No reminders saved yet.</p>
            ) : (
              reminders.map((r) => (
                <div
                  key={r.id}
                  onClick={() => toggleDone(r)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs cursor-pointer hover:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${r.isDone ? "text-emerald-300" : "text-slate-500"}`}
                    />
                    <span className={r.isDone ? "line-through text-slate-500" : "text-slate-200"}>
                      {r.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GlassBadge>{r.createdBy}</GlassBadge>
                    {r.dueDate && <span className="text-[11px] text-slate-500">{formatDate(r.dueDate)}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
