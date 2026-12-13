import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [customers, orders, products] = await Promise.all([
    prisma.customer.findMany({
      where: { businessId: auth.business.id },
      include: { orders: { include: { items: true }, orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: { businessId: auth.business.id },
      include: { items: true },
    }),
    prisma.product.findMany({ where: { businessId: auth.business.id } }),
  ]);

  const now = Date.now();
  const enriched = customers.map((c) => {
    const totalSpent = c.orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((s, o) => s + o.total, 0);
    const orderCount = c.orders.length;
    const aov = orderCount > 0 ? totalSpent / orderCount : 0;
    const daysSinceLast = c.lastPurchaseAt
      ? Math.floor((now - new Date(c.lastPurchaseAt).getTime()) / (24 * 60 * 60 * 1000))
      : 999;

    let segment: "FREQUENT" | "RETURNING" | "INACTIVE" | "NEW" = "NEW";
    if (daysSinceLast > 30 && orderCount > 0) segment = "INACTIVE";
    else if (orderCount >= 3) segment = "FREQUENT";
    else if (orderCount === 2) segment = "RETURNING";

    return {
      ...c,
      totalSpent,
      orderCount,
      aov,
      daysSinceLast,
      segment,
    };
  });

  // Product popularity vs slow-moving analysis
  const prodStats = new Map<string, { name: string; soldQty: number; revenue: number }>();
  for (const p of products) prodStats.set(p.id, { name: p.name, soldQty: 0, revenue: 0 });
  for (const ord of orders) {
    if (ord.status === "CANCELLED") continue;
    for (const item of ord.items) {
      if (!item.productId) continue;
      const s = prodStats.get(item.productId);
      if (s) {
        s.soldQty += item.quantity;
        s.revenue += item.total;
      }
    }
  }
  const rankedProducts = Array.from(prodStats.values()).sort((a, b) => b.soldQty - a.soldQty);

  return NextResponse.json({
    customers: enriched,
    popularProducts: rankedProducts.slice(0, 4),
    slowMovingProducts: rankedProducts.slice(-3).reverse(),
    currency: auth.business.currency,
  });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) return NextResponse.json({ error: "Customer name is required." }, { status: 400 });

    const customer = await prisma.customer.create({
      data: {
        businessId: auth.business.id,
        name,
        email: String(body.email || "").trim(),
        phone: String(body.phone || "").trim(),
        city: String(body.city || "").trim(),
        notes: String(body.notes || "").trim(),
        loyaltyPoints: Math.max(0, Math.floor(Number(body.loyaltyPoints || 0))),
        loyaltyTier: String(body.loyaltyTier || "BRONZE").toUpperCase(),
        marketingConsent: Boolean(body.marketingConsent),
      },
    });

    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    console.error("Customers POST error:", err);
    return NextResponse.json({ error: "Unable to create customer record." }, { status: 500 });
  }
}
