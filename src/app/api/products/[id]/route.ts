import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.product.findFirst({
    where: { id, businessId: auth.business.id },
  });
  if (!existing) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  const body = await req.json();
  const updated = await prisma.product.update({
    where: { id: existing.id },
    data: {
      name: body.name !== undefined ? String(body.name).trim() : existing.name,
      category: body.category !== undefined ? String(body.category).trim() : existing.category,
      description: body.description !== undefined ? String(body.description).trim() : existing.description,
      price: body.price !== undefined ? Number(body.price) : existing.price,
      costPrice: body.costPrice !== undefined ? Number(body.costPrice) : existing.costPrice,
      discountPercent:
        body.discountPercent !== undefined
          ? Math.min(90, Math.max(0, Number(body.discountPercent)))
          : existing.discountPercent,
      stock: body.stock !== undefined ? Math.max(0, Math.floor(Number(body.stock))) : existing.stock,
      lowStockThreshold:
        body.lowStockThreshold !== undefined
          ? Math.max(1, Math.floor(Number(body.lowStockThreshold)))
          : existing.lowStockThreshold,
      isAvailable: body.isAvailable !== undefined ? Boolean(body.isAvailable) : existing.isAvailable,
      imageUrl: body.imageUrl !== undefined ? String(body.imageUrl) : existing.imageUrl,
      supplierName:
        body.supplierName !== undefined ? String(body.supplierName).trim() : existing.supplierName,
      supplierContact:
        body.supplierContact !== undefined ? String(body.supplierContact).trim() : existing.supplierContact,
    },
  });

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const deleted = await prisma.product.deleteMany({
    where: { id, businessId: auth.business.id },
  });
  if (deleted.count === 0) return NextResponse.json({ error: "Product not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
