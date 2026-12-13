"use client";

import React, { useEffect, useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { DualComparisonChart } from "@/components/charts/svg-charts";
import { GlassBadge, GlassCard } from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";
import { formatCurrency } from "@/lib/utils";

export default function WhatIfSimulatorPage() {
  const { business } = useWorkspace();
  const [baseRevenue, setBaseRevenue] = useState(50000);
  const [baseExpense, setBaseExpense] = useState(20000);

  const [priceDeltaPct, setPriceDeltaPct] = useState(8);
  const [discountPct, setDiscountPct] = useState(0);
  const [extraAdBudget, setExtraAdBudget] = useState(3000);
  const [inventoryBoostPct, setInventoryBoostPct] = useState(15);
  const [newProductRevenue, setNewProductRevenue] = useState(8000);

  useEffect(() => {
    fetch("/api/dashboard?range=month")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.kpis?.totalRevenue > 0) {
          setBaseRevenue(Math.round(d.kpis.totalRevenue));
          setBaseExpense(Math.round(d.kpis.totalExpenses || d.kpis.totalRevenue * 0.4));
        }
      });
  }, []);

  const projection = useMemo(() => {
    // Elasticity-aware transparent estimation formula
    const priceDemandFactor = Math.max(0.65, 1 - priceDeltaPct * 0.006);
    const discountDemandBoost = 1 + discountPct * 0.012;
    const adLift = extraAdBudget * 2.4;
    const stockCapFactor = 1 + Math.min(inventoryBoostPct, 40) * 0.004;

    const effectivePriceMult = (1 + priceDeltaPct / 100) * (1 - discountPct / 100);
    const projectedCoreRevenue =
      baseRevenue * effectivePriceMult * priceDemandFactor * discountDemandBoost * stockCapFactor;
    const projectedRevenue = Math.round(projectedCoreRevenue + adLift + newProductRevenue);
    const cogsRatio = baseRevenue > 0 ? Math.min(0.75, baseExpense / baseRevenue) : 0.42;
    const projectedExpense = Math.round(
      baseExpense +
        extraAdBudget +
        (projectedRevenue - baseRevenue) * (cogsRatio * 0.65) +
        newProductRevenue * 0.45,
    );
    const currentProfit = baseRevenue - baseExpense;
    const projectedProfit = projectedRevenue - projectedExpense;

    return {
      currentProfit,
      projectedRevenue,
      projectedExpense,
      projectedProfit,
      deltaProfit: projectedProfit - currentProfit,
    };
  }, [baseRevenue, baseExpense, priceDeltaPct, discountPct, extraAdBudget, inventoryBoostPct, newProductRevenue]);

  const cur = business.currency;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">What-If Business Simulator</h1>
          <p className="text-xs text-slate-400">
            Model price adjustments, promotional discounts, ad spend, inventory expansion, and new product launches.
          </p>
        </div>
        <GlassBadge tone="warning">Projected Estimates Only · Not Guaranteed</GlassBadge>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <GlassCard className="space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <SlidersHorizontal className="h-4 w-4" />
            Simulation Levers
          </div>

          {[
            { label: "Price Change (%)", value: priceDeltaPct, min: -25, max: 35, step: 1, set: setPriceDeltaPct, suffix: "%" },
            { label: "Promotional Discount (%)", value: discountPct, min: 0, max: 30, step: 1, set: setDiscountPct, suffix: "%" },
            { label: `Additional Ad Budget (${cur})`, value: extraAdBudget, min: 0, max: 30000, step: 500, set: setExtraAdBudget, suffix: "" },
            { label: "Inventory Capacity Increase (%)", value: inventoryBoostPct, min: 0, max: 60, step: 5, set: setInventoryBoostPct, suffix: "%" },
            { label: `New Product Launch Target (${cur})`, value: newProductRevenue, min: 0, max: 50000, step: 1000, set: setNewProductRevenue, suffix: "" },
          ].map((ctrl) => (
            <div key={ctrl.label} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">{ctrl.label}</span>
                <span className="font-mono font-semibold text-slate-100">
                  {ctrl.suffix ? `${ctrl.value}${ctrl.suffix}` : formatCurrency(ctrl.value, cur)}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={ctrl.value}
                onChange={(e) => ctrl.set(Number(e.target.value))}
                className="w-full accent-slate-200 cursor-pointer"
              />
            </div>
          ))}
        </GlassCard>

        <div className="space-y-5 lg:col-span-7">
          <div className="grid gap-3.5 sm:grid-cols-3">
            <GlassCard className="p-4">
              <div className="text-xs text-slate-400">Current Baseline Profit</div>
              <div className="mt-1.5 text-xl font-semibold text-slate-200">
                {formatCurrency(projection.currentProfit, cur)}
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-xs text-slate-400">Estimated Revenue</div>
              <div className="mt-1.5 text-xl font-semibold text-slate-50">
                {formatCurrency(projection.projectedRevenue, cur)}
              </div>
            </GlassCard>
            <GlassCard className="p-4">
              <div className="text-xs text-slate-400">Estimated Profit</div>
              <div
                className={`mt-1.5 text-xl font-semibold ${
                  projection.deltaProfit >= 0 ? "text-emerald-200" : "text-rose-200"
                }`}
              >
                {formatCurrency(projection.projectedProfit, cur)}
              </div>
              <div className="text-[11px] text-slate-400">
                {projection.deltaProfit >= 0 ? "+" : ""}
                {formatCurrency(projection.deltaProfit, cur)} vs baseline
              </div>
            </GlassCard>
          </div>

          <GlassCard className="p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-100">
              Current vs Hypothetical Scenario (Estimate)
            </h2>
            <DualComparisonChart
              data={[
                { label: "Current Baseline", primary: baseRevenue, secondary: baseExpense },
                {
                  label: "Simulated Estimate",
                  primary: projection.projectedRevenue,
                  secondary: projection.projectedExpense,
                },
              ]}
              primaryLabel="Revenue"
              secondaryLabel="Expenses"
              currency={cur}
            />
            <p className="mt-3 text-[11px] text-slate-500">
              Disclaimer: Hypothetical outputs use price-elasticity and campaign-multiplier estimates based on your workspace baseline. Actual market results depend on customer demand and execution.
            </p>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
