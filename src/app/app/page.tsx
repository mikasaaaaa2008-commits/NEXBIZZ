"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Calendar,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingCart,
  Users,
} from "lucide-react";
import {
  DualComparisonChart,
  DonutSegmentChart,
  HorizontalBarList,
  SmoothAreaLineChart,
} from "@/components/charts/svg-charts";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
} from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency } from "@/lib/utils";

interface DashboardPayload {
  isDemo: boolean;
  range: string;
  kpis: {
    totalRevenue: number;
    totalSales: number;
    totalExpenses: number;
    netProfit: number;
    pendingPayments: number;
    pendingPayables: number;
    totalCustomers: number;
    totalOrders: number;
    lowStockAlerts: number;
    bestProduct: { name: string; revenue: number; qty: number } | null;
    slowestProduct: { name: string; revenue: number; qty: number } | null;
  };
  charts: {
    revenueVsExpenses: { label: string; primary: number; secondary: number }[];
    monthlySales: { label: string; value: number }[];
    revenueDistribution: { label: string; value: number }[];
    productPerformance: { label: string; value: number; sub?: string }[];
    customerGrowth: { label: string; value: number }[];
    profitTrend: { label: string; value: number }[];
    categorySales: { label: string; value: number }[];
  };
  lowStockProducts: { id: string; name: string; stock: number; lowStockThreshold: number; unit: string }[];
}

const DATE_PRESETS = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "year", label: "This Year" },
  { id: "custom", label: "Custom Range" },
] as const;

export default function DashboardPage() {
  const { business, dict } = useWorkspace();
  const [range, setRange] = useState<string>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ range });
      if (range === "custom" && fromDate) qs.set("from", fromDate);
      if (range === "custom" && toDate) qs.set("to", toDate);
      const res = await fetch(`/api/dashboard?${qs.toString()}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [range, fromDate, toDate]);

  useEffect(() => {
    if (range !== "custom" || (fromDate && toDate)) {
      loadDashboard();
    }
  }, [range, fromDate, toDate, loadDashboard]);

  const cur = business.currency;
  const k = data?.kpis;

  return (
    <div className="space-y-6">
      {/* Header & Date Filters */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">
              {dict.dashboard}
            </h1>
            <GlassBadge tone={business.isDemo ? "info" : "positive"}>
              {business.isDemo ? "Demo Business Data" : "Live Business Data"}
            </GlassBadge>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Real-time financial, customer, order, and inventory intelligence for {business.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DATE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setRange(p.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                range === p.id
                  ? "bg-slate-200 text-slate-950"
                  : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
              }`}
            >
              {p.label}
            </button>
          ))}
          <GlassButton size="sm" variant="ghost" onClick={loadDashboard} aria-label="Refresh metrics">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </GlassButton>
        </div>
      </div>

      {range === "custom" && (
        <GlassCard className="flex flex-wrap items-end gap-3 p-4">
          <Calendar className="h-4 w-4 text-slate-400 mb-2.5" />
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">From Date</label>
            <GlassInput type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-slate-400">To Date</label>
            <GlassInput type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <GlassButton size="sm" variant="primary" onClick={loadDashboard}>
            Apply Custom Range
          </GlassButton>
        </GlassCard>
      )}

      {/* Primary KPI Grid */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{dict.totalRevenue}</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-50">
            {formatCurrency(k?.totalRevenue ?? 0, cur)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Confirmed Store &amp; Order Sales: {formatCurrency(k?.totalSales ?? 0, cur)}
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{dict.totalExpenses}</span>
            <ArrowDownRight className="h-4 w-4 text-slate-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-50">
            {formatCurrency(k?.totalExpenses ?? 0, cur)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Supplier Payables Open: {formatCurrency(k?.pendingPayables ?? 0, cur)}
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{dict.netProfit}</span>
            <IndianRupee className="h-4 w-4 text-slate-300" />
          </div>
          <div
            className={`mt-2 text-2xl font-semibold ${
              (k?.netProfit ?? 0) >= 0 ? "text-emerald-200" : "text-rose-200"
            }`}
          >
            {formatCurrency(k?.netProfit ?? 0, cur)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {k && k.totalRevenue > 0
              ? `${((k.netProfit / k.totalRevenue) * 100).toFixed(1)}% profit margin`
              : "Record income & expenses in Khata"}
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{dict.pendingPayments}</span>
            <AlertTriangle className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-amber-200">
            {formatCurrency(k?.pendingPayments ?? 0, cur)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            <Link href="/app/khata" className="hover:underline">
              Collect customer receivables →
            </Link>
          </div>
        </GlassCard>
      </div>

      {/* Secondary Operational KPI Strip */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <GlassCard variant="subtle" className="p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Users className="h-3.5 w-3.5" />
            {dict.totalCustomers}
          </div>
          <div className="mt-1.5 text-xl font-semibold text-slate-100">
            {k?.totalCustomers ?? 0}
          </div>
        </GlassCard>

        <GlassCard variant="subtle" className="p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShoppingCart className="h-3.5 w-3.5" />
            {dict.totalOrders}
          </div>
          <div className="mt-1.5 text-xl font-semibold text-slate-100">
            {k?.totalOrders ?? 0}
          </div>
        </GlassCard>

        <GlassCard variant="subtle" className="p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Package className="h-3.5 w-3.5 text-amber-300" />
            {dict.lowStockAlerts}
          </div>
          <div className="mt-1.5 text-xl font-semibold text-amber-200">
            {k?.lowStockAlerts ?? 0}
          </div>
        </GlassCard>

        <GlassCard variant="subtle" className="p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Award className="h-3.5 w-3.5 text-emerald-300" />
            Best-Performing Product
          </div>
          <div className="mt-1.5 truncate text-sm font-semibold text-slate-100">
            {k?.bestProduct ? k.bestProduct.name : "No sales yet"}
          </div>
          {k?.bestProduct && (
            <div className="text-[11px] text-slate-400">
              {formatCurrency(k.bestProduct.revenue, cur)} ({k.bestProduct.qty} sold)
            </div>
          )}
        </GlassCard>

        <GlassCard variant="subtle" className="p-4">
          <div className="text-xs text-slate-400">Slowest-Performing Product</div>
          <div className="mt-1.5 truncate text-sm font-semibold text-slate-100">
            {k?.slowestProduct ? k.slowestProduct.name : "Needs more catalog data"}
          </div>
          {k?.slowestProduct && (
            <div className="text-[11px] text-slate-400">
              {formatCurrency(k.slowestProduct.revenue, cur)} ({k.slowestProduct.qty} sold)
            </div>
          )}
        </GlassCard>
      </div>

      {/* Charts Grid (All 7 Requested Visualizations) */}
      <div className="grid gap-5 lg:grid-cols-12">
        <GlassCard className="p-5 lg:col-span-7">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">
            1. Revenue vs Expenses
          </h2>
          <DualComparisonChart
            data={data?.charts.revenueVsExpenses || []}
            primaryLabel="Revenue"
            secondaryLabel="Expenses"
            currency={cur}
          />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">
            2. Revenue Distribution
          </h2>
          <DonutSegmentChart
            segments={data?.charts.revenueDistribution || []}
            currency={cur}
          />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">
            3. Monthly Sales Trajectory
          </h2>
          <SmoothAreaLineChart
            data={data?.charts.monthlySales || []}
            label="Monthly Sales"
            currency={cur}
          />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">
            4. Profit Trend
          </h2>
          <SmoothAreaLineChart
            data={data?.charts.profitTrend || []}
            label="Net Profit"
            currency={cur}
          />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">
            5. Product Performance
          </h2>
          <HorizontalBarList
            items={data?.charts.productPerformance || []}
            currency={cur}
          />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">
            6. Category-wise Sales
          </h2>
          <HorizontalBarList
            items={data?.charts.categorySales || []}
            currency={cur}
          />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">
            7. Customer Growth
          </h2>
          <SmoothAreaLineChart
            data={data?.charts.customerGrowth || []}
            label="Cumulative Customers"
            isCurrency={false}
            height={190}
          />
        </GlassCard>
      </div>

      {/* Low Stock Action Strip */}
      {data && data.lowStockProducts.length > 0 && (
        <GlassCard className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-amber-200">
              Low-Stock Alerts ({data.lowStockProducts.length})
            </h2>
            <Link href="/app/inventory" className="text-xs text-slate-300 hover:underline">
              Open Inventory &amp; Restock →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-amber-400/20 bg-amber-500/5 px-3.5 py-2.5 text-xs"
              >
                <span className="font-medium text-slate-100">{p.name}</span>
                <span className="font-mono text-amber-200">
                  {p.stock} / min {p.lowStockThreshold} {p.unit}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
