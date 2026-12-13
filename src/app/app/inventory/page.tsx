"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowDownUp, Boxes, Plus } from "lucide-react";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassSelect,
} from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency, formatDate } from "@/lib/utils";

interface InventoryData {
  products: {
    id: string;
    name: string;
    sku: string;
    stock: number;
    lowStockThreshold: number;
    unit: string;
    costPrice: number;
    price: number;
    supplierName: string;
    supplierContact: string;
  }[];
  movements: {
    id: string;
    type: string;
    quantity: number;
    unitCost: number;
    supplier: string;
    note: string;
    createdAt: string;
    product: { name: string; sku: string; unit: string };
  }[];
  restockSuggestions: {
    productId: string;
    name: string;
    currentStock: number;
    threshold: number;
    recommendedOrderQty: number;
    supplier: string;
    estimatedCost: number;
  }[];
  summary: { totalUnits: number; costValuation: number; retailValuation: number; skuCount: number };
}

export default function InventoryPage() {
  const { business } = useWorkspace();
  const [data, setData] = useState<InventoryData | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [productId, setProductId] = useState("");
  const [type, setType] = useState("STOCK_IN");
  const [quantity, setQuantity] = useState("10");
  const [unitCost, setUnitCost] = useState("");
  const [supplier, setSupplier] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/inventory");
    if (res.ok) {
      const json: InventoryData = await res.json();
      setData(json);
      if (json.products[0] && !productId) setProductId(json.products[0].id);
    }
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) return;
    setSaving(true);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          type,
          quantity: Number(quantity),
          unitCost: Number(unitCost || 0),
          supplier,
          note,
        }),
      });
      if (res.ok) {
        setModalOpen(false);
        setNote("");
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const cur = business.currency;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Inventory &amp; Stock</h1>
          <p className="text-xs text-slate-400">
            Track stock-in, stock-out, suppliers, stock valuation, and automatic sales deductions.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)} disabled={!data?.products.length}>
          <Plus className="h-4 w-4" />
          Record Stock Movement
        </GlassButton>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Active SKUs</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">
            {data?.summary.skuCount ?? 0}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Total Stock Units</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">
            {data?.summary.totalUnits ?? 0}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Cost Valuation</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">
            {formatCurrency(data?.summary.costValuation ?? 0, cur)}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Retail Valuation</div>
          <div className="mt-1.5 text-2xl font-semibold text-emerald-200">
            {formatCurrency(data?.summary.retailValuation ?? 0, cur)}
          </div>
        </GlassCard>
      </div>

      {data && data.restockSuggestions.length > 0 && (
        <GlassCard className="p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-200">
            <AlertTriangle className="h-4 w-4" />
            Restocking Suggestions ({data.restockSuggestions.length})
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {data.restockSuggestions.map((s) => (
              <div
                key={s.productId}
                className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-500/5 p-3.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-100">{s.name}</div>
                  <div className="mt-0.5 text-slate-400">
                    Current: {s.currentStock} · Min: {s.threshold} · Supplier: {s.supplier}
                  </div>
                </div>
                <GlassButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setProductId(s.productId);
                    setType("STOCK_IN");
                    setQuantity(String(s.recommendedOrderQty));
                    setSupplier(s.supplier);
                    setNote("Restock order replenishment");
                    setModalOpen(true);
                  }}
                >
                  Restock +{s.recommendedOrderQty}
                </GlassButton>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* SKU Stock Table */}
      <GlassCard className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-sm font-semibold text-slate-100">
          <Boxes className="h-4 w-4 text-slate-300" />
          SKU Stock &amp; Suppliers
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.03] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Stock Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(data?.products || []).map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-100">{p.name}</div>
                    <div className="text-[11px] text-slate-400">{p.sku}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {p.supplierName || "—"}
                    {p.supplierContact && <div className="text-[11px] text-slate-500">{p.supplierContact}</div>}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-200">
                    {p.stock} {p.unit}
                  </td>
                  <td className="px-4 py-3">
                    <GlassBadge tone={p.stock <= p.lowStockThreshold ? "warning" : "positive"}>
                      {p.stock <= p.lowStockThreshold ? "Low Stock" : "Healthy"}
                    </GlassBadge>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-200">
                    {formatCurrency(p.stock * (p.costPrice || p.price * 0.5), cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Movement History */}
      <GlassCard className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 text-sm font-semibold text-slate-100">
          <ArrowDownUp className="h-4 w-4 text-slate-300" />
          Product Movement History
        </div>
        <div className="divide-y divide-white/5">
          {(data?.movements || []).map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
              <div>
                <span className="font-medium text-slate-100">{m.product.name}</span>
                <span className="ml-2 text-slate-400">{m.note}</span>
              </div>
              <div className="flex items-center gap-3">
                <GlassBadge tone={m.type === "STOCK_IN" ? "positive" : "neutral"}>{m.type}</GlassBadge>
                <span className="font-mono font-semibold text-slate-200">
                  {m.type === "STOCK_IN" ? "+" : "-"}
                  {m.quantity} {m.product.unit}
                </span>
                <span className="text-slate-500">{formatDate(m.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Stock Movement"
        subtitle="Update physical stock count and log movement history."
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Product</label>
            <GlassSelect value={productId} onChange={(e) => setProductId(e.target.value)}>
              {(data?.products || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Current: {p.stock} {p.unit})
                </option>
              ))}
            </GlassSelect>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Movement Type</label>
              <GlassSelect value={type} onChange={(e) => setType(e.target.value)}>
                <option value="STOCK_IN">Stock In (Purchase)</option>
                <option value="STOCK_OUT">Stock Out (Damage / Sample)</option>
                <option value="ADJUSTMENT">Set Exact Count</option>
              </GlassSelect>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Quantity</label>
              <GlassInput type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Supplier</label>
              <GlassInput value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="Supplier name" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Unit Cost ({cur})</label>
              <GlassInput type="number" step="0.01" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Note</label>
            <GlassInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="Purchase bill # or reason" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" disabled={saving}>
              {saving ? "Saving..." : "Apply Stock Update"}
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
