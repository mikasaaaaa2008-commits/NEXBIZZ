"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Plus, Trash2, Upload } from "lucide-react";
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

interface ProductRow {
  id: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  price: number;
  costPrice: number;
  discountPercent: number;
  stock: number;
  lowStockThreshold: number;
  unit: string;
  imageUrl: string | null;
  isAvailable: boolean;
}

interface OrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  source: string;
  status: string;
  paymentStatus: string;
  total: number;
  notes: string;
  createdAt: string;
  items: { id: string; productName: string; quantity: number; unitPrice: number }[];
}

export default function OnlineStorePage() {
  const { business } = useWorkspace();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [tab, setTab] = useState<"catalog" | "orders">("catalog");
  const [modalOpen, setModalOpen] = useState(false);

  // Add product state
  const [name, setName] = useState("");
  const [category, setCategory] = useState("General");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [stock, setStock] = useState("10");
  const [unit, setUnit] = useState("pcs");
  const [imageUrl, setImageUrl] = useState("/tiles/tile-storefront.svg");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    const [pRes, oRes] = await Promise.all([fetch("/api/products"), fetch("/api/orders")]);
    if (pRes.ok) setProducts((await pRes.json()).products || []);
    if (oRes.ok) setOrders((await oRes.json()).orders || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Image upload failed");
      setImageUrl(data.url);
    } finally {
      setUploading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          description,
          price: Number(price),
          costPrice: Number(costPrice || 0),
          discountPercent: Number(discountPercent || 0),
          stock: Number(stock || 0),
          unit,
          imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed to add product.");
      setModalOpen(false);
      setName("");
      setDescription("");
      setPrice("");
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (p: ProductRow) => {
    await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !p.isAvailable }),
    });
    await loadAll();
  };

  const deleteProduct = async (id: string) => {
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const updateOrderStatus = async (id: string, status: string, paymentStatus?: string) => {
    await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...(paymentStatus ? { paymentStatus } : {}) }),
    });
    await loadAll();
  };

  const cur = business.currency;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">My Online Store</h1>
          <p className="text-xs text-slate-400">
            Manage storefront products, customer enquiries, and order requests with auto stock deduction.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/store/${business.slug}`} target="_blank">
            <GlassButton variant="secondary" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Open Public Storefront
            </GlassButton>
          </Link>
          <GlassButton variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Product
          </GlassButton>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab("catalog")}
          className={`rounded-xl px-4 py-2 text-xs font-medium cursor-pointer ${
            tab === "catalog" ? "bg-slate-200 text-slate-950" : "border border-white/10 text-slate-300"
          }`}
        >
          Product Catalog ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`rounded-xl px-4 py-2 text-xs font-medium cursor-pointer ${
            tab === "orders" ? "bg-slate-200 text-slate-950" : "border border-white/10 text-slate-300"
          }`}
        >
          Enquiries &amp; Order Requests ({orders.length})
        </button>
      </div>

      {tab === "catalog" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.length === 0 ? (
            <GlassCard className="col-span-full p-8 text-center text-sm text-slate-400">
              Your online store catalog is empty. Click &ldquo;Add Product&rdquo; to publish your first item.
            </GlassCard>
          ) : (
            products.map((p) => (
              <GlassCard key={p.id} className="flex flex-col justify-between p-4">
                <div>
                  <div className="mb-3 aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-slate-900">
                    <img
                      src={p.imageUrl || "/tiles/tile-storefront.svg"}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-100">{p.name}</h3>
                    <GlassBadge tone={p.isAvailable ? "positive" : "neutral"}>
                      {p.isAvailable ? "Live" : "Hidden"}
                    </GlassBadge>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{p.category} · SKU {p.sku}</p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-300">{p.description}</p>
                </div>

                <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-base font-semibold text-slate-50">
                      {formatCurrency(p.price * (1 - p.discountPercent / 100), cur)}
                    </span>
                    <span className={p.stock <= p.lowStockThreshold ? "text-amber-300" : "text-slate-400"}>
                      Stock: {p.stock} {p.unit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <GlassButton size="sm" variant="secondary" onClick={() => toggleAvailability(p)}>
                      {p.isAvailable ? "Hide on Store" : "Publish Live"}
                    </GlassButton>
                    <button
                      type="button"
                      onClick={() => deleteProduct(p.id)}
                      aria-label="Delete product"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((ord) => (
            <GlassCard key={ord.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-100">
                      {ord.orderNumber}
                    </span>
                    <GlassBadge tone={ord.status === "COMPLETED" ? "positive" : ord.status === "ENQUIRY" ? "info" : "warning"}>
                      {ord.status}
                    </GlassBadge>
                    <GlassBadge tone={ord.paymentStatus === "PAID" ? "positive" : "neutral"}>
                      {ord.paymentStatus}
                    </GlassBadge>
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-100">
                    {ord.customerName} {ord.customerPhone && `· ${ord.customerPhone}`}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {ord.items.map((it) => `${it.quantity}x ${it.productName}`).join(", ")} · {formatDate(ord.createdAt)}
                  </div>
                  {ord.notes && <div className="mt-1 text-xs text-slate-400">{ord.notes}</div>}
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="text-lg font-semibold text-slate-100">
                    {formatCurrency(ord.total, cur)}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(ord.status === "ENQUIRY" || ord.status === "PENDING") && (
                      <GlassButton
                        size="sm"
                        variant="primary"
                        onClick={() => updateOrderStatus(ord.id, "CONFIRMED")}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Confirm &amp; Deduct Stock
                      </GlassButton>
                    )}
                    {ord.status === "CONFIRMED" && (
                      <GlassButton
                        size="sm"
                        variant="secondary"
                        onClick={() => updateOrderStatus(ord.id, "COMPLETED", "PAID")}
                      >
                        Mark Completed &amp; Paid
                      </GlassButton>
                    )}
                  </div>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Storefront Product"
        subtitle="Upload an image and configure pricing, discount, and stock."
      >
        <form onSubmit={handleCreateProduct} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Product Name</label>
              <GlassInput value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Category</label>
              <GlassInput value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Price</label>
              <GlassInput type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Cost</label>
              <GlassInput type="number" step="0.01" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Discount %</label>
              <GlassInput type="number" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Initial Stock</label>
              <GlassInput type="number" value={stock} onChange={(e) => setStock(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 items-end">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Unit</label>
              <GlassSelect value={unit} onChange={(e) => setUnit(e.target.value)}>
                <option value="pcs">pcs</option>
                <option value="boxes">boxes</option>
                <option value="cakes">cakes</option>
                <option value="loaves">loaves</option>
                <option value="kg">kg</option>
                <option value="hampers">hampers</option>
              </GlassSelect>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs text-slate-300">Product Photo</label>
              <label className="flex h-10 items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-3 text-xs text-slate-300 hover:bg-white/[0.06] cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Uploading..." : "Upload Image (PNG/JPG/WebP)"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f);
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Description</label>
            <GlassTextarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          {error && <p className="text-xs text-rose-300">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary" disabled={saving || uploading}>
              {saving ? "Saving..." : "Publish Product"}
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
