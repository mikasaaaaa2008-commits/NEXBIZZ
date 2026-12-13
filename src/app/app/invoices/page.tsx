"use client";

import React, { useCallback, useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { Download, Plus, Printer, Trash2 } from "lucide-react";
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
import { formatCurrency, formatDate, safeJsonParse } from "@/lib/utils";

interface InvoiceItem {
  name: string;
  qty: number;
  price: number;
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  docType: string;
  partyName: string;
  partyEmail: string;
  partyPhone: string;
  partyAddress: string;
  issueDate: string;
  dueDate: string | null;
  itemsJson: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  paymentStatus: string;
  notes: string;
}

export default function InvoicesPage() {
  const { business } = useWorkspace();
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewInv, setPreviewInv] = useState<InvoiceRow | null>(null);

  const [docType, setDocType] = useState("INVOICE");
  const [partyName, setPartyName] = useState("");
  const [partyPhone, setPartyPhone] = useState("");
  const [partyEmail, setPartyEmail] = useState("");
  const [partyAddress, setPartyAddress] = useState("");
  const [taxRate, setTaxRate] = useState("5");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [paymentStatus, setPaymentStatus] = useState("PENDING");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<InvoiceItem[]>([{ name: "", qty: 1, price: 0 }]);

  const load = useCallback(async () => {
    const res = await fetch("/api/invoices");
    if (res.ok) {
      const d = await res.json();
      setInvoices(d.invoices || []);
      if (d.invoices?.[0] && !previewInv) setPreviewInv(d.invoices[0]);
    }
  }, [previewInv]);

  useEffect(() => {
    load();
  }, [load]);

  const createInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        docType,
        partyName,
        partyPhone,
        partyEmail,
        partyAddress,
        taxRate: Number(taxRate),
        discountAmount: Number(discountAmount),
        paymentStatus,
        notes,
        items: items.filter((it) => it.name.trim()),
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setModalOpen(false);
      setPreviewInv(d.invoice);
      setPartyName("");
      setItems([{ name: "", qty: 1, price: 0 }]);
      await load();
    }
  };

  const downloadPdf = (inv: InvoiceRow) => {
    const doc = new jsPDF();
    const cur = business.currency;
    const lineItems = safeJsonParse<InvoiceItem[]>(inv.itemsJson, []);
    doc.setFontSize(18);
    doc.text(business.name, 14, 20);
    doc.setFontSize(10);
    doc.text(`${business.address || ""} ${business.city || ""}`, 14, 26);
    if (business.gstin) doc.text(`GSTIN: ${business.gstin}`, 14, 31);

    doc.setFontSize(14);
    doc.text(`${inv.docType} · ${inv.invoiceNumber}`, 14, 44);
    doc.setFontSize(10);
    doc.text(`Issue Date: ${formatDate(inv.issueDate)}`, 14, 51);
    doc.text(`Status: ${inv.paymentStatus}`, 14, 56);
    doc.text(`Billed To: ${inv.partyName}`, 14, 65);
    if (inv.partyPhone) doc.text(`Phone: ${inv.partyPhone}`, 14, 70);
    if (inv.partyAddress) doc.text(`Address: ${inv.partyAddress}`, 14, 75);

    let y = 90;
    doc.setFontSize(10);
    doc.text("Item", 14, y);
    doc.text("Qty", 125, y);
    doc.text("Price", 148, y);
    doc.text("Total", 176, y);
    y += 4;
    doc.line(14, y, 196, y);
    y += 7;

    for (const item of lineItems) {
      doc.text(item.name.slice(0, 50), 14, y);
      doc.text(String(item.qty), 125, y);
      doc.text(formatCurrency(item.price, cur), 148, y);
      doc.text(formatCurrency(item.qty * item.price, cur), 176, y);
      y += 7;
    }

    y += 6;
    doc.line(120, y, 196, y);
    y += 7;
    doc.text(`Subtotal: ${formatCurrency(inv.subtotal, cur)}`, 132, y);
    y += 6;
    doc.text(`Discount: -${formatCurrency(inv.discountAmount, cur)}`, 132, y);
    y += 6;
    doc.text(`Tax (${inv.taxRate}%): ${formatCurrency(inv.taxAmount, cur)}`, 132, y);
    y += 8;
    doc.setFontSize(12);
    doc.text(`Total: ${formatCurrency(inv.total, cur)}`, 132, y);

    if (inv.notes) {
      doc.setFontSize(9);
      doc.text(`Notes: ${inv.notes}`, 14, y + 16);
    }
    doc.save(`${inv.invoiceNumber}.pdf`);
  };

  const markPaid = async (id: string) => {
    await fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentStatus: "PAID" }),
    });
    await load();
  };

  const deleteInvoice = async (id: string) => {
    await fetch(`/api/invoices/${id}`, { method: "DELETE" });
    if (previewInv?.id === id) setPreviewInv(null);
    await load();
  };

  const cur = business.currency;
  const previewItems = previewInv ? safeJsonParse<InvoiceItem[]>(previewInv.itemsJson, []) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Smart Invoice Generator</h1>
          <p className="text-xs text-slate-400">
            Generate GST-ready Invoices, Receipts, Quotations, and Purchase records with PDF export.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          New Document
        </GlassButton>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Document List */}
        <div className="space-y-2.5 lg:col-span-5 no-print">
          {invoices.map((inv) => (
            <GlassCard
              key={inv.id}
              onClick={() => setPreviewInv(inv)}
              className={`p-4 cursor-pointer ${
                previewInv?.id === inv.id ? "border-slate-200/40" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-100">
                      {inv.invoiceNumber}
                    </span>
                    <GlassBadge>{inv.docType}</GlassBadge>
                  </div>
                  <div className="mt-1 text-sm font-medium text-slate-200">{inv.partyName}</div>
                  <div className="text-[11px] text-slate-400">{formatDate(inv.issueDate)}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-semibold text-slate-100">
                    {formatCurrency(inv.total, cur)}
                  </div>
                  <GlassBadge tone={inv.paymentStatus === "PAID" ? "positive" : "warning"}>
                    {inv.paymentStatus}
                  </GlassBadge>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Printable / Exportable Document Preview */}
        <div className="lg:col-span-7">
          {previewInv ? (
            <GlassCard variant="elevated" className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 no-print">
                <div className="text-xs text-slate-400">Live Document Preview</div>
                <div className="flex flex-wrap gap-2">
                  {previewInv.paymentStatus !== "PAID" && (
                    <GlassButton size="sm" variant="secondary" onClick={() => markPaid(previewInv.id)}>
                      Mark Paid
                    </GlassButton>
                  )}
                  <GlassButton size="sm" variant="secondary" onClick={() => window.print()}>
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </GlassButton>
                  <GlassButton size="sm" variant="primary" onClick={() => downloadPdf(previewInv)}>
                    <Download className="h-3.5 w-3.5" />
                    Export PDF
                  </GlassButton>
                  <button
                    type="button"
                    onClick={() => deleteInvoice(previewInv.id)}
                    aria-label="Delete invoice"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-5 text-sm">
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <div className="text-lg font-semibold text-slate-50">{business.name}</div>
                    <div className="text-xs text-slate-400">
                      {[business.address, business.city, business.state].filter(Boolean).join(", ")}
                    </div>
                    {business.gstin && (
                      <div className="font-mono text-xs text-slate-400">GSTIN: {business.gstin}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-base font-semibold text-slate-100">
                      {previewInv.docType} #{previewInv.invoiceNumber}
                    </div>
                    <div className="text-xs text-slate-400">
                      Issued {formatDate(previewInv.issueDate)}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-black/30 p-3.5 text-xs">
                  <div className="text-slate-400">Bill To</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-100">{previewInv.partyName}</div>
                  <div className="text-slate-400">
                    {[previewInv.partyAddress, previewInv.partyPhone, previewInv.partyEmail]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>

                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-slate-400">
                    <tr>
                      <th className="py-2">Description</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Unit Price</th>
                      <th className="py-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {previewItems.map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 text-slate-200">{it.name}</td>
                        <td className="py-2.5 text-right font-mono">{it.qty}</td>
                        <td className="py-2.5 text-right font-mono">{formatCurrency(it.price, cur)}</td>
                        <td className="py-2.5 text-right font-mono font-semibold">
                          {formatCurrency(it.qty * it.price, cur)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="ml-auto max-w-xs space-y-1.5 border-t border-white/10 pt-3 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatCurrency(previewInv.subtotal, cur)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Discount</span>
                    <span className="font-mono">-{formatCurrency(previewInv.discountAmount, cur)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Tax ({previewInv.taxRate}%)</span>
                    <span className="font-mono">{formatCurrency(previewInv.taxAmount, cur)}</span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2 text-base font-semibold text-slate-50">
                    <span>Total</span>
                    <span className="font-mono">{formatCurrency(previewInv.total, cur)}</span>
                  </div>
                </div>

                {previewInv.notes && (
                  <p className="border-t border-white/10 pt-3 text-xs text-slate-400">
                    Notes: {previewInv.notes}
                  </p>
                )}
              </div>
            </GlassCard>
          ) : (
            <GlassCard className="p-8 text-center text-xs text-slate-400">
              Select or create a document to preview and export PDF.
            </GlassCard>
          )}
        </div>
      </div>

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Smart Invoice / Document"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={createInvoice} className="space-y-3.5">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Document Type</label>
              <GlassSelect value={docType} onChange={(e) => setDocType(e.target.value)}>
                <option value="INVOICE">Invoice</option>
                <option value="RECEIPT">Receipt</option>
                <option value="QUOTATION">Quotation</option>
                <option value="PURCHASE">Purchase Record</option>
              </GlassSelect>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Payment Status</label>
              <GlassSelect value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
                <option value="PARTIAL">Partial</option>
                <option value="DRAFT">Draft</option>
              </GlassSelect>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Tax %</label>
              <GlassInput type="number" step="0.5" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <GlassInput value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder="Customer / Supplier Name" required />
            <GlassInput value={partyPhone} onChange={(e) => setPartyPhone(e.target.value)} placeholder="Phone" />
            <GlassInput value={partyEmail} onChange={(e) => setPartyEmail(e.target.value)} placeholder="Email" />
            <GlassInput value={partyAddress} onChange={(e) => setPartyAddress(e.target.value)} placeholder="Billing Address" />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Line Items</span>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, { name: "", qty: 1, price: 0 }])}
                className="text-slate-200 hover:underline cursor-pointer"
              >
                + Add Item
              </button>
            </div>
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <GlassInput
                  className="col-span-6"
                  placeholder="Item or service description"
                  value={it.name}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)),
                    )
                  }
                  required
                />
                <GlassInput
                  className="col-span-2"
                  type="number"
                  min={1}
                  placeholder="Qty"
                  value={it.qty}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, qty: Number(e.target.value) } : row)),
                    )
                  }
                />
                <GlassInput
                  className="col-span-4"
                  type="number"
                  step="0.01"
                  placeholder="Unit Price"
                  value={it.price || ""}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, price: Number(e.target.value) } : row)),
                    )
                  }
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Discount ({cur})</label>
              <GlassInput type="number" step="0.01" value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Notes</label>
              <GlassTextarea rows={1} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Payment terms or note" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="primary">
              Generate Document
            </GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
