import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [products, movements] = await Promise.all([
    prisma.product.findMany({
      where: { businessId: auth.business.id },
      orderBy: { stock: "asc" },
    }),
    prisma.inventoryMovement.findMany({
      where: { businessId: auth.business.id },
      include: { product: { select: { name: true, sku: true, unit: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
  ]);

  const totalUnits = products.reduce((s, p) => s + p.stock, 0);
  const costValuation = products.reduce((s, p) => s + p.stock * (p.costPrice || p.price * 0.5), 0);
  const retailValuation = products.reduce((s, p) => s + p.stock * p.price, 0);
  const lowStock = products.filter((p) => p.stock <= p.lowStockThreshold);

  const restockSuggestions = lowStock.map((p) => ({
    productId: p.id,
    name: p.name,
    currentStock: p.stock,
    threshold: p.lowStockThreshold,
    recommendedOrderQty: Math.max(p.lowStockThreshold * 3 - p.stock, 5),
    supplier: p.supplierName || "Primary Supplier",
    estimatedCost: Math.max(p.lowStockThreshold * 3 - p.stock, 5) * (p.costPrice || p.price * 0.5),
  }));

  return NextResponse.json({
    products,
    movements,
    lowStock,
    restockSuggestions,
    summary: { totalUnits, costValuation, retailValuation, skuCount: products.length },
    currency: auth.business.currency,
  });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const productId = String(body.productId || "");
    const type = String(body.type || "STOCK_IN").toUpperCase();
    const quantity = Math.floor(Number(body.quantity));
    const unitCost = Number(body.unitCost || 0);
    const supplier = String(body.supplier || "").trim();
    const note = String(body.note || "").trim();

    if (!["STOCK_IN", "STOCK_OUT", "ADJUSTMENT"].includes(type)) {
      return NextResponse.json({ error: "Invalid stock movement type." }, { status: 400 });
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return NextResponse.json({ error: "Quantity must be positive." }, { status: 400 });
    }

    const product = await prisma.product.findFirst({
      where: { id: productId, businessId: auth.business.id },
    });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    const nextStock =
      type === "STOCK_IN"
        ? product.stock + quantity
        : type === "STOCK_OUT"
          ? Math.max(0, product.stock - quantity)
          : quantity;

    const [updatedProduct, movement] = await prisma.$transaction([
      prisma.product.update({
        where: { id: product.id },
        data: {
          stock: nextStock,
          ...(supplier ? { supplierName: supplier } : {}),
        },
      }),
      prisma.inventoryMovement.create({
        data: {
          businessId: auth.business.id,
          productId: product.id,
          type,
          quantity,
          unitCost: Number.isFinite(unitCost) ? unitCost : product.costPrice,
          supplier: supplier || product.supplierName,
          note: note || `${type} update`,
        },
      }),
    ]);

    return NextResponse.json({ product: updatedProduct, movement }, { status: 201 });
  } catch (err) {
    console.error("Inventory POST error:", err);
    return NextResponse.json({ error: "Unable to record inventory movement." }, { status: 500 });
  }
}
