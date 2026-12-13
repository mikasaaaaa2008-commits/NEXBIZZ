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
  const existing = await prisma.order.findFirst({
    where: { id, businessId: auth.business.id },
    include: { items: true },
  });
  if (!existing) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const body = await req.json();
  const nextStatus = body.status ? String(body.status).toUpperCase() : existing.status;
  const nextPayment = body.paymentStatus
    ? String(body.paymentStatus).toUpperCase()
    : existing.paymentStatus;

  const wasConfirmed = existing.status === "CONFIRMED" || existing.status === "COMPLETED";
  const nowConfirmed = nextStatus === "CONFIRMED" || nextStatus === "COMPLETED";

  const updated = await prisma.$transaction(async (tx) => {
    const ord = await tx.order.update({
      where: { id: existing.id },
      data: { status: nextStatus, paymentStatus: nextPayment },
      include: { items: true },
    });

    // Automatic stock deduction when first transitioning into CONFIRMED / COMPLETED
    if (!wasConfirmed && nowConfirmed) {
      for (const item of existing.items) {
        if (!item.productId) continue;
        const prod = await tx.product.findFirst({
          where: { id: item.productId, businessId: auth.business.id },
        });
        if (!prod) continue;
        const nextStock = Math.max(0, prod.stock - item.quantity);
        await tx.product.update({
          where: { id: prod.id },
          data: { stock: nextStock },
        });
        await tx.inventoryMovement.create({
          data: {
            businessId: auth.business.id,
            productId: prod.id,
            type: "SALE",
            quantity: item.quantity,
            unitCost: prod.costPrice,
            note: `Auto-deducted upon confirming ${existing.orderNumber}`,
          },
        });
        if (nextStock <= prod.lowStockThreshold) {
          await tx.notification.create({
            data: {
              businessId: auth.business.id,
              title: `Low stock alert: ${prod.name}`,
              body: `Stock dropped to ${nextStock} ${prod.unit} after ${existing.orderNumber}.`,
              type: "LOW_STOCK",
              link: "/app/inventory",
            },
          });
        }
      }
      if (existing.customerId) {
        await tx.customer.update({
          where: { id: existing.customerId },
          data: {
            loyaltyPoints: { increment: Math.max(5, Math.floor(existing.total / 25)) },
            lastPurchaseAt: new Date(),
          },
        });
      }
    }

    if (existing.paymentStatus !== "PAID" && nextPayment === "PAID") {
      await tx.khataEntry.create({
        data: {
          businessId: auth.business.id,
          type: "INCOME",
          partyType: "CUSTOMER",
          partyName: existing.customerName,
          customerId: existing.customerId,
          category: "Online Store Sales",
          amount: existing.total,
          status: "SETTLED",
          paymentMode: "UPI",
          notes: `Payment recorded for ${existing.orderNumber}`,
        },
      });
    }

    return ord;
  });

  return NextResponse.json({ order: updated });
}
