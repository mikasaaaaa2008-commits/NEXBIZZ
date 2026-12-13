"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Phone, Send, ShoppingBag, Store } from "lucide-react";
import AuroraBackground from "@/components/ui/aurora-background";
import { NexbizLogo } from "@/components/brand/nexbiz-logo";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassSelect,
  GlassTextarea,
} from "@/components/glass/glass-primitives";
import { formatCurrency } from "@/lib/utils";

interface StoreProduct {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  discountPercent: number;
  stock: number;
  unit: string;
  imageUrl: string | null;
}

interface StoreBusiness {
  id: string;
  name: string;
  slug: string;
  category: string;
  tagline: string;
  description: string;
  city: string;
  state: string;
  phone: string;
  currency: string;
  isDemo: boolean;
  products: StoreProduct[];
}

export default function PublicStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [business, setBusiness] = useState<StoreBusiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [requestType, setRequestType] = useState<"ORDER_REQUEST" | "ENQUIRY">("ORDER_REQUEST");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    fetch(`/api/storefront/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.business) setBusiness(data.business);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const categories = business
    ? ["ALL", ...Array.from(new Set(business.products.map((p) => p.category)))]
    : ["ALL"];

  const filteredProducts = business
    ? business.products.filter(
        (p) => categoryFilter === "ALL" || p.category === categoryFilter,
      )
    : [];

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !business) return;
    setSubmitting(true);
    setSubmitError("");
    setSubmitMessage("");

    try {
      const res = await fetch(`/api/storefront/${business.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProduct.id,
          customerName,
          customerPhone,
          customerEmail,
          quantity,
          requestType,
          notes,
          marketingConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Unable to send request.");
        return;
      }
      setSubmitMessage(`Request #${data.orderNumber} sent! ${data.message}`);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setNotes("");
    } catch {
      setSubmitError("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080b] text-sm text-slate-400">
        Loading storefront...
      </div>
    );
  }

  if (!business) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#07080b] p-6 text-center">
        <Store className="h-10 w-10 text-slate-500" />
        <h1 className="text-xl font-semibold text-slate-100">Storefront not found</h1>
        <Link href="/">
          <GlassButton variant="primary">Return to NEXBIZ</GlassButton>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07080b] text-slate-100">
      <AuroraBackground className="px-4 py-10 sm:px-6" starCount={24}>
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/">
              <NexbizLogo size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              {business.isDemo && <GlassBadge tone="info">Demo Storefront</GlassBadge>}
              <Link href="/signup">
                <GlassButton size="sm" variant="secondary">
                  Launch Your Own Store
                </GlassButton>
              </Link>
            </div>
          </div>

          <GlassCard variant="elevated" className="p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="space-y-2">
                <GlassBadge>{business.category}</GlassBadge>
                <h1 className="text-3xl font-semibold text-slate-50 sm:text-4xl">
                  {business.name}
                </h1>
                <p className="max-w-2xl text-sm text-slate-300">
                  {business.description || business.tagline}
                </p>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                {(business.city || business.state) && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {[business.city, business.state].filter(Boolean).join(", ")}
                  </span>
                )}
                {business.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {business.phone}
                  </span>
                )}
              </div>
            </div>
          </GlassCard>
        </div>
      </AuroraBackground>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-100">
            Catalog ({filteredProducts.length} items)
          </h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1.5 text-xs transition cursor-pointer ${
                  categoryFilter === cat
                    ? "bg-slate-200 font-semibold text-slate-950"
                    : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                }`}
              >
                {cat === "ALL" ? "All Categories" : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((p) => {
            const finalPrice = p.price * (1 - p.discountPercent / 100);
            return (
              <GlassCard key={p.id} className="flex flex-col justify-between overflow-hidden p-4">
                <div>
                  <div className="mb-3 aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-slate-900">
                    <img
                      src={p.imageUrl || "/tiles/tile-storefront.svg"}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-100">{p.name}</h3>
                    {p.discountPercent > 0 && (
                      <GlassBadge tone="positive">{p.discountPercent}% OFF</GlassBadge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{p.category}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{p.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <div>
                    <div className="text-lg font-semibold text-slate-50">
                      {formatCurrency(finalPrice, business.currency)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {p.stock > 0 ? `${p.stock} ${p.unit} available` : "Made to order / enquiry"}
                    </div>
                  </div>
                  <GlassButton
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setSelectedProduct(p);
                      setSubmitMessage("");
                      setSubmitError("");
                      setQuantity(1);
                    }}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Request / Enquire
                  </GlassButton>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </main>

      <GlassModal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct ? `Request: ${selectedProduct.name}` : ""}
        subtitle="Submits an order request or enquiry directly to the business. No online payment is charged."
      >
        {selectedProduct && (
          <form onSubmit={handleSubmitRequest} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Request Type</label>
                <GlassSelect
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as "ORDER_REQUEST" | "ENQUIRY")}
                >
                  <option value="ORDER_REQUEST">Order Request</option>
                  <option value="ENQUIRY">Product Enquiry</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Quantity ({selectedProduct.unit})
                </label>
                <GlassInput
                  type="number"
                  min={1}
                  max={100}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Your Name</label>
              <GlassInput
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full name"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Phone / WhatsApp</label>
                <GlassInput
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98..."
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Email</label>
                <GlassInput
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Notes / Customization</label>
              <GlassTextarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Preferred pickup/delivery date or customization note..."
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                className="rounded border-white/20"
              />
              Opt in to occasional loyalty reward updates from {business.name}
            </label>

            {submitError && (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                {submitError}
              </div>
            )}
            {submitMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitMessage}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <GlassButton type="button" variant="secondary" onClick={() => setSelectedProduct(null)}>
                Close
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={submitting}>
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Sending..." : "Submit Request"}
              </GlassButton>
            </div>
          </form>
        )}
      </GlassModal>
    </div>
  );
}
