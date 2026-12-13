"use client";

import React, { useCallback, useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassSelect,
} from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency, formatDate } from "@/lib/utils";

const REPORT_TYPES = [
  { id: "sales", label: "Sales Report" },
  { id: "revenue", label: "Revenue Report" },
  { id: "expenses", label: "Expense Report" },
  { id: "pl", label: "Profit & Loss Statement" },
  { id: "customers", label: "Customer Report" },
  { id: "inventory", label: "Inventory Report" },
  { id: "products", label: "Product Performance Report" },
  { id: "payments", label: "Payments & Receivables Report" },
  { id: "marketing", label: "Marketing & Campaigns Report" },
  { id: "health", label: "Business Health Report" },
] as const;

export default function ExportableReportsPage() {
  const { business } = useWorkspace();
  const [reportType, setReportType] = useState<(typeof REPORT_TYPES)[number]["id"]>("sales");
  const [range, setRange] = useState("all");
  const [rows, setRows] = useState<Record<string, string | number>[]>([]);
  const [loading, setLoading] = useState(true);

  const cur = business.currency;

  const buildReport = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, khataRes, invRes, custRes, ordRes, promoRes] = await Promise.all([
        fetch(`/api/dashboard?range=${range}`),
        fetch("/api/khata"),
        fetch("/api/inventory"),
        fetch("/api/customers"),
        fetch("/api/orders"),
        fetch("/api/promotions"),
      ]);

      const dash = dashRes.ok ? await dashRes.json() : null;
      const khata = khataRes.ok ? (await khataRes.json()).entries || [] : [];
      const inv = invRes.ok ? await invRes.json() : null;
      const customers = custRes.ok ? (await custRes.json()).customers || [] : [];
      const orders = ordRes.ok ? (await ordRes.json()).orders || [] : [];
      const drafts = promoRes.ok ? (await promoRes.json()).drafts || [] : [];

      let nextRows: Record<string, string | number>[] = [];

      if (reportType === "sales") {
        nextRows = orders.map((o: { orderNumber: string; customerName: string; status: string; paymentStatus: string; total: number; createdAt: string }) => ({
          Order: o.orderNumber,
          Customer: o.customerName,
          Status: o.status,
          Payment: o.paymentStatus,
          Total: formatCurrency(o.total, cur),
          Date: formatDate(o.createdAt),
        }));
      } else if (reportType === "revenue") {
        nextRows = khata
          .filter((e: { type: string }) => e.type === "INCOME")
          .map((e: { occurredAt: string; partyName: string; category: string; paymentMode: string; amount: number }) => ({
            Date: formatDate(e.occurredAt),
            Source: e.partyName,
            Category: e.category,
            Mode: e.paymentMode,
            Amount: formatCurrency(e.amount, cur),
          }));
      } else if (reportType === "expenses") {
        nextRows = khata
          .filter((e: { type: string }) => e.type === "EXPENSE")
          .map((e: { occurredAt: string; partyName: string; category: string; paymentMode: string; amount: number }) => ({
            Date: formatDate(e.occurredAt),
            Supplier: e.partyName,
            Category: e.category,
            Mode: e.paymentMode,
            Amount: formatCurrency(e.amount, cur),
          }));
      } else if (reportType === "pl") {
        nextRows = (dash?.charts?.revenueVsExpenses || []).map((m: { label: string; primary: number; secondary: number }) => ({
          Period: m.label,
          Revenue: formatCurrency(m.primary, cur),
          Expenses: formatCurrency(m.secondary, cur),
          NetProfit: formatCurrency(m.primary - m.secondary, cur),
        }));
      } else if (reportType === "customers") {
        nextRows = customers.map((c: { name: string; segment: string; orderCount: number; aov: number; totalSpent: number; loyaltyTier: string }) => ({
          Customer: c.name,
          Segment: c.segment,
          Orders: c.orderCount,
          AOV: formatCurrency(c.aov, cur),
          TotalSpend: formatCurrency(c.totalSpent, cur),
          Tier: c.loyaltyTier,
        }));
      } else if (reportType === "inventory") {
        nextRows = (inv?.products || []).map((p: { sku: string; name: string; stock: number; unit: string; costPrice: number; price: number }) => ({
          SKU: p.sku,
          Product: p.name,
          Stock: `${p.stock} ${p.unit}`,
          UnitCost: formatCurrency(p.costPrice, cur),
          RetailPrice: formatCurrency(p.price, cur),
          CostValue: formatCurrency(p.stock * p.costPrice, cur),
        }));
      } else if (reportType === "products") {
        nextRows = (dash?.charts?.productPerformance || []).map((p: { label: string; value: number; sub?: string }) => ({
          Product: p.label,
          Volume: p.sub || "0 units",
          Revenue: formatCurrency(p.value, cur),
        }));
      } else if (reportType === "payments") {
        nextRows = khata
          .filter((e: { type: string }) => e.type === "RECEIVABLE" || e.type === "PAYABLE")
          .map((e: { type: string; partyName: string; status: string; amount: number; dueDate: string | null }) => ({
            Type: e.type,
            Party: e.partyName,
            Status: e.status,
            Amount: formatCurrency(e.amount, cur),
            DueDate: e.dueDate ? formatDate(e.dueDate) : "—",
          }));
      } else if (reportType === "marketing") {
        nextRows = drafts.map((d: { title: string; channel: string; festival: string; budget: number; status: string }) => ({
          Campaign: d.title,
          Channel: d.channel,
          Festival: d.festival || "General",
          Budget: formatCurrency(d.budget, cur),
          Status: d.status,
        }));
      } else if (reportType === "health") {
        nextRows = (dash?.health?.pillars || []).map((p: { name: string; weight: string; score: number; detail: string }) => ({
          Pillar: p.name,
          Weight: p.weight,
          Score: dash?.health?.hasSufficientData ? `${p.score}/100` : "Insufficient Data",
          Detail: p.detail,
        }));
      }

      setRows(nextRows);
    } finally {
      setLoading(false);
    }
  }, [reportType, range, cur]);

  useEffect(() => {
    buildReport();
  }, [buildReport]);

  const activeTitle = REPORT_TYPES.find((r) => r.id === reportType)?.label || "Report";

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Notice: "No data records found" }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, reportType.toUpperCase());
    XLSX.writeFile(wb, `${business.slug}-${reportType}-report.xlsx`);
  };

  const exportPdf = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.text(`${business.name} — ${activeTitle}`, 14, 18);
    doc.setFontSize(10);
    doc.text(
      `Generated ${new Date().toLocaleDateString("en-IN")} · ${business.isDemo ? "Demonstration Data" : "Live Business Data"}`,
      14,
      25,
    );

    if (rows.length === 0) {
      doc.text("No records available for the selected report and filter.", 14, 38);
    } else {
      const headers = Object.keys(rows[0]);
      const colW = Math.floor(265 / headers.length);
      let y = 36;
      doc.setFontSize(9);
      headers.forEach((h, i) => doc.text(h, 14 + i * colW, y));
      y += 4;
      doc.line(14, y, 282, y);
      y += 6;

      for (const r of rows.slice(0, 26)) {
        headers.forEach((h, i) => {
          doc.text(String(r[h] ?? "").slice(0, 28), 14 + i * colW, y);
        });
        y += 6.5;
        if (y > 190) {
          doc.addPage();
          y = 20;
        }
      }
    }
    doc.save(`${business.slug}-${reportType}-report.pdf`);
  };

  const columns = rows.length ? Object.keys(rows[0]) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-slate-50">Exportable Business Reports</h1>
            <GlassBadge tone={business.isDemo ? "info" : "positive"}>
              {business.isDemo ? "Demo Dataset" : "Live Database"}
            </GlassBadge>
          </div>
          <p className="text-xs text-slate-400">
            Generate filtered operational &amp; financial reports with real PDF and Excel (.xlsx) downloads.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <GlassButton variant="secondary" size="sm" onClick={exportPdf}>
            <FileText className="h-3.5 w-3.5" />
            Export PDF
          </GlassButton>
          <GlassButton variant="primary" size="sm" onClick={exportExcel}>
            <Download className="h-3.5 w-3.5" />
            Export Excel (.xlsx)
          </GlassButton>
        </div>
      </div>

      <GlassCard className="flex flex-wrap items-center gap-3 p-4">
        <FileSpreadsheet className="h-4 w-4 text-slate-300" />
        <GlassSelect
          value={reportType}
          onChange={(e) => setReportType(e.target.value as (typeof REPORT_TYPES)[number]["id"])}
          className="w-64"
        >
          {REPORT_TYPES.map((rt) => (
            <option key={rt.id} value={rt.id}>
              {rt.label}
            </option>
          ))}
        </GlassSelect>
        <GlassSelect value={range} onChange={(e) => setRange(e.target.value)} className="w-40">
          <option value="all">All Time</option>
          <option value="year">This Year</option>
          <option value="month">This Month</option>
          <option value="week">This Week</option>
          <option value="today">Today</option>
        </GlassSelect>
      </GlassCard>

      <GlassCard className="overflow-hidden">
        <div className="border-b border-white/10 px-4 py-3 text-sm font-semibold text-slate-100">
          {activeTitle} ({rows.length} rows)
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Compiling report...</div>
          ) : rows.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No records available for this report yet.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.03] text-slate-400 uppercase tracking-wider">
                <tr>
                  {columns.map((c) => (
                    <th key={c} className="px-4 py-3">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((r, idx) => (
                  <tr key={idx}>
                    {columns.map((c) => (
                      <td key={c} className="px-4 py-3 text-slate-200">{String(r[c])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
