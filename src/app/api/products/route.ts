import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const products = await prisma.product.findMany({
    where: { businessId: auth.business.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products, currency: auth.business.currency });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const price = Number(body.price);
    const costPrice = Number(body.costPrice || 0);
    const discountPercent = Math.min(90, Math.max(0, Number(body.discountPercent || 0)));
    const stock = Math.max(0, Math.floor(Number(body.stock || 0)));
    const lowStockThreshold = Math.max(1, Math.floor(Number(body.lowStockThreshold || 5)));

    if (!name) return NextResponse.json({ error: "Product name is required." }, { status: 400 });
    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json({ error: "Price must be greater than zero." }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: {
        businessId: auth.business.id,
        name,
        sku: String(body.sku || `SKU-${Date.now().toString().slice(-5)}`).trim(),
        category: String(body.category || "General").trim(),
        description: String(body.description || "").trim(),
        price,
        costPrice: Number.isFinite(costPrice) ? Math.max(0, costPrice) : 0,
        discountPercent,
        stock,
        lowStockThreshold,
        unit: String(body.unit || "pcs").trim(),
        imageUrl: body.imageUrl ? String(body.imageUrl) : "/tiles/tile-storefront.svg",
        isAvailable: body.isAvailable !== false,
        supplierName: String(body.supplierName || "").trim(),
        supplierContact: String(body.supplierContact || "").trim(),
      },
    });

    if (stock > 0) {
      await prisma.inventoryMovement.create({
        data: {
          businessId: auth.business.id,
          productId: product.id,
          type: "STOCK_IN",
          quantity: stock,
          unitCost: product.costPrice,
          supplier: product.supplierName,
          note: "Initial product catalog stock",
        },
      });
    }

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("Product POST error:", err);
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}
