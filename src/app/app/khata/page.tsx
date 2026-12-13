"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Plus, Search, Trash2 } from "lucide-react";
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

interface KhataEntry {
  id: string;
  type: "INCOME" | "EXPENSE" | "RECEIVABLE" | "PAYABLE";
  partyType: string;
  partyName: string;
  category: string;
  amount: number;
  status: string;
  paymentMode: string;
  dueDate: string | null;
  occurredAt: string;
  notes: string;
}

export default function SmartKhataPage() {
  const { business } = useWorkspace();
  const [entries, setEntries] = useState<KhataEntry[]>([]);
  const [totals, setTotals] = useState({ income: 0, expense: 0, receivable: 0, payable: 0 });
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  // Form fields
  const [type, setType] = useState("INCOME");
  const [partyType, setPartyType] = useState("CUSTOMER");
  const [partyName, setPartyName] = useState("");
  const [category, setCategory] = useState("Sales");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [occurredAt, setOccurredAt] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const qs = new URLSearchParams();
    if (typeFilter !== "ALL") qs.set("type", typeFilter);
    if (statusFilter !== "ALL") qs.set("status", statusFilter);
    if (search.trim()) qs.set("q", search.trim());
    const res = await fetch(`/api/khata?${qs.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setEntries(d.entries || []);
      setTotals(d.totals || { income: 0, expense: 0, receivable: 0, payable: 0 });
    }
  }, [typeFilter, statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/khata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          partyType,
          partyName,
          category,
          amount: Number(amount),
          paymentMode,
          occurredAt,
          dueDate: dueDate || undefined,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Unable to save.");
      setModalOpen(false);
      setPartyName("");
      setAmount("");
      setNotes("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const settleEntry = async (id: string) => {
    await fetch(`/api/khata/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "SETTLED" }),
    });
    await load();
  };

  const deleteEntry = async (id: string) => {
    await fetch(`/api/khata/${id}`, { method: "DELETE" });
    await load();
  };

  const cur = business.currency;
  const netPL = totals.income - totals.expense;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Smart Khata</h1>
          <p className="text-xs text-slate-400">
            Unified income, expenses, customer receivables, supplier payables, and P&amp;L ledger.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Record Entry
        </GlassButton>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Total Income</div>
          <div className="mt-1.5 text-xl font-semibold text-emerald-200">
            {formatCurrency(totals.income, cur)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Total Expenses</div>
          <div className="mt-1.5 text-xl font-semibold text-slate-100">
            {formatCurrency(totals.expense, cur)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Net P&amp;L</div>
          <div className={`mt-1.5 text-xl font-semibold ${netPL >= 0 ? "text-emerald-200" : "text-rose-200"}`}>
            {formatCurrency(netPL, cur)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Customer Receivables</div>
          <div className="mt-1.5 text-xl font-semibold text-amber-200">
            {formatCurrency(totals.receivable, cur)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Supplier Payables</div>
          <div className="mt-1.5 text-xl font-semibold text-sky-200">
            {formatCurrency(totals.payable, cur)}
          </div>
        </GlassCard>
      </div>

      {/* Filters */}
      <GlassCard className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <GlassInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search party, category, or notes..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "INCOME", "EXPENSE", "RECEIVABLE", "PAYABLE"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer ${
                typeFilter === t ? "bg-slate-200 text-slate-950" : "border border-white/10 text-slate-300"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <GlassSelect
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-36"
        >
          <option value="ALL">All Status</option>
          <option value="SETTLED">Settled</option>
          <option value="PENDING">Pending</option>
          <option value="OVERDUE">Overdue</option>
        </GlassSelect>
      </GlassCard>

      {/* Ledger Table */}
      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-white/[0.03] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Party / Ledger</th>
                <th className="px-4 py-3">Category &amp; Mode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No Smart Khata entries match this filter yet.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-300">
                      {formatDate(entry.occurredAt)}
                    </td>
                    <td className="px-4 py-3">
                      <GlassBadge
                        tone={
                          entry.type === "INCOME"
                            ? "positive"
                            : entry.type === "RECEIVABLE"
                              ? "warning"
                              : entry.type === "PAYABLE"
                                ? "info"
                                : "neutral"
                        }
                      >
                        {entry.type}
                      </GlassBadge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">{entry.partyName}</div>
                      {entry.notes && <div className="text-[11px] text-slate-400">{entry.notes}</div>}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {entry.category} · <span className="text-slate-400">{entry.paymentMode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <GlassBadge
                        tone={
                          entry.status === "SETTLED"
                            ? "positive"
                            : entry.status === "OVERDUE"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {entry.status}
                      </GlassBadge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-100">
                      {entry.type === "EXPENSE" || entry.type === "PAYABLE" ? "-" : "+"}
                      {formatCurrency(entry.amount, cur)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {entry.status !== "SETTLED" && (
                          <GlassButton
                            size="sm"
                            variant="secondary"
                            onClick={() => settleEntry(entry.id)}
                          >
                            <Check className="h-3 w-3" />
                            Settle
                          </GlassButton>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteEntry(entry.id)}
                          aria-label="Delete entry"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Smart Khata Entry"
        subtitle="Add income, expense, customer receivable, or supplier payable."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Entry Type</label>
              <GlassSelect value={type} onChange={(e) => setType(e.target.value)}>
                <option value="INCOME">Income</option>
                <option value="EXPENSE">Expense</option>
                <option value="RECEIVABLE">Customer Receivable</option>
                <option value="PAYABLE">Supplier Payable</option>
              </GlassSelect>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Ledger Group</label>
              <GlassSelect value={partyType} onChange={(e) => setPartyType(e.target.value)}>
                <option value="CUSTOMER">Customer Ledger</option>
                <option value="SUPPLIER">Supplier Ledger</option>
                <option value="GENERAL">General Ops</option>
              </GlassSelect>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Party / Title</label>
              <GlassInput
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="Customer or Supplier name"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Amount ({cur})</label>
              <GlassInput
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Category</label>
              <GlassInput value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Mode</label>
              <GlassSelect value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="BANK">Bank Transfer</option>
                <option value="CARD">Card</option>
              </GlassSelect>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Date</label>
              <GlassInput type="date" value={occurredAt} onChange={(e) => setOccurredAt(e.target.value)} />
            </div>
          </div>

          {(type === "RECEIVABLE" || type === "PAYABLE") && (
            <div>
              <label className="mb-1 block text-xs text-slate-300">Due Date (Optional)</label>
              <GlassInput type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs text-slate-300">Notes</label>
            <GlassTextarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Invoice reference, ingredients bought, or delivery details..."
            />
          </div>

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Save Khata Entry"}
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
