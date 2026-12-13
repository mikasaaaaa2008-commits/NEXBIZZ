import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orders = await prisma.order.findMany({
    where: { businessId: auth.business.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders, currency: auth.business.currency });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();
    const customerEmail = String(body.customerEmail || "").trim();
    const productId = body.productId ? String(body.productId) : null;
    const quantity = Math.max(1, Math.floor(Number(body.quantity || 1)));
    const status = String(body.status || "PENDING").toUpperCase();
    const paymentStatus = String(body.paymentStatus || "UNPAID").toUpperCase();
    const notes = String(body.notes || "").trim();

    if (!customerName) {
      return NextResponse.json({ error: "Customer name is required." }, { status: 400 });
    }

    let product = null;
    if (productId) {
      product = await prisma.product.findFirst({
        where: { id: productId, businessId: auth.business.id },
      });
    }

    const unitPrice = product
      ? Number((product.price * (1 - product.discountPercent / 100)).toFixed(2))
      : Number(body.unitPrice || 0);
    const itemName = product ? product.name : String(body.productName || "Custom Order").trim();

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return NextResponse.json({ error: "Select a valid product or enter a positive price." }, { status: 400 });
    }

    const subtotal = unitPrice * quantity;
    const taxAmount = Number(body.taxAmount || 0);
    const total = subtotal + taxAmount;
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;

    const order = await prisma.$transaction(async (tx) => {
      // Find or create customer
      let customer = null;
      if (customerEmail || customerPhone) {
        customer = await tx.customer.findFirst({
          where: {
            businessId: auth.business.id,
            OR: [
              ...(customerEmail ? [{ email: customerEmail }] : []),
              ...(customerPhone ? [{ phone: customerPhone }] : []),
            ],
          },
        });
      }
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            businessId: auth.business.id,
            name: customerName,
            email: customerEmail,
            phone: customerPhone,
            loyaltyPoints: status === "CONFIRMED" || status === "COMPLETED" ? Math.floor(total / 25) : 0,
            lastPurchaseAt: new Date(),
          },
        });
      }

      const created = await tx.order.create({
        data: {
          businessId: auth.business.id,
          orderNumber,
          customerId: customer.id,
          customerName,
          customerPhone,
          customerEmail,
          source: "MANUAL",
          status,
          paymentStatus,
          subtotal,
          taxAmount,
          total,
          notes,
          items: {
            create: [
              {
                productId: product?.id ?? null,
                productName: itemName,
                quantity,
                unitPrice,
                total: subtotal,
              },
            ],
          },
        },
        include: { items: true },
      });

      // Automatic stock deduction when confirmed/completed
      if ((status === "CONFIRMED" || status === "COMPLETED") && product) {
        await tx.product.update({
          where: { id: product.id },
          data: { stock: Math.max(0, product.stock - quantity) },
        });
        await tx.inventoryMovement.create({
          data: {
            businessId: auth.business.id,
            productId: product.id,
            type: "SALE",
            quantity,
            unitCost: product.costPrice,
            note: `Order ${orderNumber} auto stock deduction`,
          },
        });
      }

      if (paymentStatus === "PAID") {
        await tx.khataEntry.create({
          data: {
            businessId: auth.business.id,
            type: "INCOME",
            partyType: "CUSTOMER",
            partyName: customerName,
            customerId: customer.id,
            category: product?.category || "Sales",
            amount: total,
            status: "SETTLED",
            paymentMode: "UPI",
            notes: `Auto-logged from Order ${orderNumber}`,
          },
        });
      }

      return created;
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error("Orders POST error:", err);
    return NextResponse.json({ error: "Failed to create order." }, { status: 500 });
  }
}
