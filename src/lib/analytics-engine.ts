import { prisma } from "@/lib/prisma";

export type DateRangePreset = "today" | "week" | "month" | "year" | "all" | "custom";

export function resolveDateBounds(preset: string, fromStr?: string | null, toStr?: string | null) {
  const now = new Date();
  const end = toStr ? new Date(`${toStr}T23:59:59.999Z`) : now;

  if (preset === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { start, end: now };
  }
  if (preset === "week") {
    const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { start, end: now };
  }
  if (preset === "month") {
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { start, end: now };
  }
  if (preset === "year") {
    const start = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    return { start, end: now };
  }
  if (preset === "custom" && fromStr) {
    const start = new Date(`${fromStr}T00:00:00.000Z`);
    if (!Number.isNaN(start.getTime())) {
      return { start, end: Number.isNaN(end.getTime()) ? now : end };
    }
  }
  return { start: new Date(0), end: now };
}

export async function computeBusinessOverview(
  businessId: string,
  preset: string = "all",
  fromStr?: string | null,
  toStr?: string | null,
) {
  const { start, end } = resolveDateBounds(preset, fromStr, toStr);

  const [products, customers, orders, khataAll, campaigns, trials] = await Promise.all([
    prisma.product.findMany({ where: { businessId }, orderBy: { createdAt: "desc" } }),
    prisma.customer.findMany({ where: { businessId }, orderBy: { createdAt: "asc" } }),
    prisma.order.findMany({
      where: { businessId, createdAt: { gte: start, lte: end } },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.khataEntry.findMany({
      where: { businessId },
      orderBy: { occurredAt: "asc" },
    }),
    prisma.campaignDraft.findMany({ where: { businessId } }),
    prisma.trialProduct.findMany({ where: { businessId } }),
  ]);

  const khataInRange = khataAll.filter((k) => k.occurredAt >= start && k.occurredAt <= end);

  const khataIncome = khataInRange
    .filter((k) => k.type === "INCOME")
    .reduce((sum, k) => sum + k.amount, 0);
  const khataExpenses = khataInRange
    .filter((k) => k.type === "EXPENSE")
    .reduce((sum, k) => sum + k.amount, 0);

  const confirmedOrders = orders.filter((o) => o.status === "CONFIRMED" || o.status === "COMPLETED");
  const totalSales = confirmedOrders.reduce((sum, o) => sum + o.total, 0);
  const totalRevenue = khataIncome > 0 ? khataIncome : totalSales;
  const totalExpenses = khataExpenses;
  const netProfit = totalRevenue - totalExpenses;

  const pendingReceivables = khataAll
    .filter((k) => k.type === "RECEIVABLE" && k.status !== "SETTLED")
    .reduce((sum, k) => sum + k.amount, 0);
  const pendingPayables = khataAll
    .filter((k) => k.type === "PAYABLE" && k.status !== "SETTLED")
    .reduce((sum, k) => sum + k.amount, 0);

  const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);

  // Product performance aggregation from order items in range
  const productAgg = new Map<string, { name: string; category: string; revenue: number; qty: number }>();
  for (const p of products) {
    productAgg.set(p.id, { name: p.name, category: p.category, revenue: 0, qty: 0 });
  }
  for (const ord of confirmedOrders) {
    for (const item of ord.items) {
      const key = item.productId || item.productName;
      const existing = productAgg.get(key) || {
        name: item.productName,
        category: "Other",
        revenue: 0,
        qty: 0,
      };
      existing.revenue += item.total;
      existing.qty += item.quantity;
      productAgg.set(key, existing);
    }
  }
  const productPerfList = Array.from(productAgg.values()).sort((a, b) => b.revenue - a.revenue);
  const bestProduct = productPerfList.find((p) => p.revenue > 0) || productPerfList[0] || null;
  const slowestProduct =
    productPerfList.length > 1 ? productPerfList[productPerfList.length - 1] : null;

  // Monthly grouping for charts (from all khata within range, grouped YYYY-MM)
  const monthMap = new Map<string, { label: string; income: number; expense: number; sortKey: string }>();
  const formatter = new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit" });
  for (const k of khataInRange) {
    if (k.type !== "INCOME" && k.type !== "EXPENSE") continue;
    const d = new Date(k.occurredAt);
    const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = formatter.format(d);
    const row = monthMap.get(sortKey) || { label, income: 0, expense: 0, sortKey };
    if (k.type === "INCOME") row.income += k.amount;
    if (k.type === "EXPENSE") row.expense += k.amount;
    monthMap.set(sortKey, row);
  }
  const sortedMonths = Array.from(monthMap.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  const revenueVsExpenses = sortedMonths.map((m) => ({
    label: m.label,
    primary: Math.round(m.income),
    secondary: Math.round(m.expense),
  }));
  const monthlySales = sortedMonths.map((m) => ({
    label: m.label,
    value: Math.round(m.income),
  }));
  const profitTrend = sortedMonths.map((m) => ({
    label: m.label,
    value: Math.round(m.income - m.expense),
  }));

  // Category-wise sales / revenue distribution
  const catMap = new Map<string, number>();
  for (const k of khataInRange) {
    if (k.type === "INCOME") {
      catMap.set(k.category || "General", (catMap.get(k.category || "General") ?? 0) + k.amount);
    }
  }
  const categorySales = Array.from(catMap.entries())
    .map(([label, value]) => ({ label, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  // Customer growth over time (cumulative by month)
  const custMonthMap = new Map<string, { label: string; count: number; sortKey: string }>();
  for (const c of customers) {
    const d = new Date(c.createdAt);
    const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = formatter.format(d);
    const row = custMonthMap.get(sortKey) || { label, count: 0, sortKey };
    row.count += 1;
    custMonthMap.set(sortKey, row);
  }
  let runningCust = 0;
  const customerGrowth = Array.from(custMonthMap.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map((m) => {
      runningCust += m.count;
      return { label: m.label, value: runningCust };
    });

  // Business Health Score (Transparent Formula + Sufficiency Guard)
  const totalDataPoints = khataAll.length + orders.length + products.length;
  const hasSufficientData = khataAll.length >= 2 && products.length >= 1;

  const profitMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  const financialHealth = hasSufficientData
    ? Math.max(15, Math.min(100, Math.round(50 + profitMarginPct * 0.65 - (pendingReceivables > totalRevenue * 0.25 ? 12 : 0))))
    : 0;
  const salesPerformance = hasSufficientData
    ? Math.max(20, Math.min(100, Math.round(Math.min(100, 40 + confirmedOrders.length * 9 + (totalRevenue > 10000 ? 15 : 5)))))
    : 0;

  const orderCountByCust = new Map<string, number>();
  for (const o of orders) {
    if (o.customerId) orderCountByCust.set(o.customerId, (orderCountByCust.get(o.customerId) ?? 0) + 1);
  }
  const repeatCustomers = Array.from(orderCountByCust.values()).filter((c) => c >= 2).length;
  const retentionRate = customers.length > 0 ? (repeatCustomers / customers.length) * 100 : 0;
  const customerRetention = hasSufficientData
    ? Math.max(25, Math.min(100, Math.round(45 + retentionRate * 0.8 + (customers.length >= 4 ? 12 : 0))))
    : 0;

  const healthyStockRatio = products.length > 0 ? (products.length - lowStockProducts.length) / products.length : 0;
  const inventoryManagement = hasSufficientData ? Math.round(healthyStockRatio * 85 + 15) : 0;
  const growthPotential = hasSufficientData
    ? Math.max(30, Math.min(100, Math.round(48 + campaigns.length * 10 + trials.length * 12 + (netProfit > 0 ? 14 : 0))))
    : 0;

  const overallHealth = hasSufficientData
    ? Math.round(
        financialHealth * 0.25 +
          salesPerformance * 0.2 +
          customerRetention * 0.2 +
          inventoryManagement * 0.15 +
          growthPotential * 0.2,
      )
    : null;

  // Dynamic recommendations based on real business metrics
  const recommendations: {
    area: string;
    priority: "High" | "Medium" | "Opportunity";
    title: string;
    rationale: string;
    actionHref: string;
    actionLabel: string;
  }[] = [];

  if (lowStockProducts.length > 0) {
    recommendations.push({
      area: "Inventory",
      priority: "High",
      title: `Restock ${lowStockProducts.length} low-stock SKU${lowStockProducts.length > 1 ? "s" : ""}`,
      rationale: `${lowStockProducts.map((p) => `${p.name} (${p.stock} ${p.unit})`).slice(0, 2).join(", ")} dropped below threshold.`,
      actionHref: "/app/inventory",
      actionLabel: "Open Inventory & Stock",
    });
  }
  if (pendingReceivables > 0) {
    recommendations.push({
      area: "Cashflow",
      priority: "High",
      title: "Collect pending customer receivables",
      rationale: `${pendingReceivables.toFixed(0)} in receivable balances await settlement in Smart Khata.`,
      actionHref: "/app/khata",
      actionLabel: "Review Smart Khata",
    });
  }
  if (slowestProduct && slowestProduct.revenue === 0) {
    recommendations.push({
      area: "Pricing & Bundles",
      priority: "Medium",
      title: `Boost demand for ${slowestProduct.name}`,
      rationale: "This catalog item recorded zero confirmed orders in the selected window. Try bundling it with your top seller or testing a 10% offer in the What-If Simulator.",
      actionHref: "/app/simulator",
      actionLabel: "Run What-If Simulation",
    });
  }
  if (campaigns.length < 3) {
    recommendations.push({
      area: "Seasonal Marketing",
      priority: "Opportunity",
      title: "Prepare an upcoming festival campaign draft",
      rationale: "Seasonal gift packs and early-bird festival combos drive higher average order value across Indian retail and food categories.",
      actionHref: "/app/festivals",
      actionLabel: "Open Festival Planner",
    });
  }
  if (trials.length === 0) {
    recommendations.push({
      area: "Product Expansion",
      priority: "Opportunity",
      title: "Validate a new offer in Product Trial Lab",
      rationale: "Test small-batch demand and customer feedback before committing full inventory budget.",
      actionHref: "/app/trial-lab",
      actionLabel: "Launch Trial Batch",
    });
  }

  return {
    kpis: {
      totalRevenue,
      totalSales,
      totalExpenses,
      netProfit,
      pendingPayments: pendingReceivables,
      pendingPayables,
      totalCustomers: customers.length,
      totalOrders: orders.length,
      confirmedOrdersCount: confirmedOrders.length,
      lowStockAlerts: lowStockProducts.length,
      bestProduct,
      slowestProduct,
    },
    charts: {
      revenueVsExpenses,
      monthlySales,
      revenueDistribution: categorySales,
      productPerformance: productPerfList.slice(0, 6).map((p) => ({
        label: p.name,
        value: Math.round(p.revenue),
        sub: `${p.qty} units sold`,
      })),
      customerGrowth,
      profitTrend,
      categorySales,
    },
    lowStockProducts,
    recentOrders: orders.slice(0, 5),
    recentKhata: khataAll.slice(-6).reverse(),
    health: {
      hasSufficientData,
      totalDataPoints,
      overallScore: overallHealth,
      pillars: [
        { name: "Financial Health", weight: "25%", score: financialHealth, detail: `Net margin ${profitMarginPct.toFixed(1)}%` },
        { name: "Sales Performance", weight: "20%", score: salesPerformance, detail: `${confirmedOrders.length} confirmed orders` },
        { name: "Customer Retention", weight: "20%", score: customerRetention, detail: `${customers.length} total customers (${repeatCustomers} repeat)` },
        { name: "Inventory Management", weight: "15%", score: inventoryManagement, detail: `${lowStockProducts.length} low-stock alerts across ${products.length} SKUs` },
        { name: "Growth Potential", weight: "20%", score: growthPotential, detail: `${campaigns.length} campaigns & ${trials.length} trial labs` },
      ],
    },
    recommendations,
  };
}
