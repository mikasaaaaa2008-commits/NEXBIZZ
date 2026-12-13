"use client";

import React, { useEffect, useState } from "react";
import { LineChart } from "lucide-react";
import {
  DualComparisonChart,
  DonutSegmentChart,
  HorizontalBarList,
  SmoothAreaLineChart,
} from "@/components/charts/svg-charts";
import { GlassBadge, GlassCard, GlassSelect } from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency } from "@/lib/utils";

interface AnalyticsData {
  kpis: {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    totalOrders: number;
    confirmedOrdersCount: number;
    pendingPayments: number;
  };
  charts: {
    revenueVsExpenses: { label: string; primary: number; secondary: number }[];
    profitTrend: { label: string; value: number }[];
    categorySales: { label: string; value: number }[];
    productPerformance: { label: string; value: number; sub?: string }[];
  };
}

export default function ReportAnalysisPage() {
  const { business } = useWorkspace();
  const [range, setRange] = useState("all");
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    fetch(`/api/dashboard?range=${range}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, [range]);

  const cur = business.currency;
  const rev = data?.kpis.totalRevenue ?? 0;
  const exp = data?.kpis.totalExpenses ?? 0;
  const profit = data?.kpis.netProfit ?? 0;
  const margin = rev > 0 ? ((profit / rev) * 100).toFixed(1) : "0.0";
  const expRatio = rev > 0 ? ((exp / rev) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Report Analysis</h1>
          <p className="text-xs text-slate-400">
            Analytical breakdown of operating margins, expense efficiency, and product contribution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <GlassBadge tone={business.isDemo ? "info" : "positive"}>
            {business.isDemo ? "Demo Analysis" : "Live Data"}
          </GlassBadge>
          <GlassSelect value={range} onChange={(e) => setRange(e.target.value)} className="w-40">
            <option value="all">All Time</option>
            <option value="year">This Year</option>
            <option value="month">This Month</option>
            <option value="week">This Week</option>
          </GlassSelect>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Operating Margin</div>
          <div className="mt-1.5 text-2xl font-semibold text-emerald-200">{margin}%</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Expense-to-Revenue Ratio</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">{expRatio}%</div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Order Conversion Share</div>
          <div className="mt-1.5 text-2xl font-semibold text-slate-100">
            {data?.kpis.totalOrders
              ? `${Math.round((data.kpis.confirmedOrdersCount / data.kpis.totalOrders) * 100)}%`
              : "0%"}
          </div>
        </GlassCard>
        <GlassCard className="p-4">
          <div className="text-xs text-slate-400">Receivable Exposure</div>
          <div className="mt-1.5 text-2xl font-semibold text-amber-200">
            {formatCurrency(data?.kpis.pendingPayments ?? 0, cur)}
          </div>
        </GlassCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <GlassCard className="p-5 lg:col-span-7">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
            <LineChart className="h-4 w-4" />
            Revenue vs Expense Velocity
          </div>
          <DualComparisonChart
            data={data?.charts.revenueVsExpenses || []}
            primaryLabel="Revenue"
            secondaryLabel="Expenses"
            currency={cur}
          />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">Category Share</h2>
          <DonutSegmentChart segments={data?.charts.categorySales || []} currency={cur} />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">Net Profit Trajectory</h2>
          <SmoothAreaLineChart data={data?.charts.profitTrend || []} label="Net Profit" currency={cur} />
        </GlassCard>

        <GlassCard className="p-5 lg:col-span-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-100">Product Revenue Contribution</h2>
          <HorizontalBarList items={data?.charts.productPerformance || []} currency={cur} />
        </GlassCard>
      </div>
    </div>
  );
}
