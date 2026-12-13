import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { seedSweetCrumbsData } from "@/lib/demo-template";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (slug === "sweet-crumbs-bakery") {
    await seedSweetCrumbsData();
  }

  const business = await prisma.business.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      tagline: true,
      description: true,
      city: true,
      state: true,
      phone: true,
      currency: true,
      logoUrl: true,
      isDemo: true,
      products: {
        where: { isAvailable: true },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          category: true,
          description: true,
          price: true,
          discountPercent: true,
          stock: true,
          unit: true,
          imageUrl: true,
          isAvailable: true,
        },
      },
    },
  });

  if (!business) {
    return NextResponse.json({ error: "Storefront not found" }, { status: 404 });
  }

  return NextResponse.json({ business });
}

// Public order request / customer enquiry (honest flow: never simulates payment completion)
export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const business = await prisma.business.findUnique({ where: { slug } });
  if (!business) return NextResponse.json({ error: "Storefront not found" }, { status: 404 });

  try {
    const body = await req.json();
    const customerName = String(body.customerName || "").trim();
    const customerPhone = String(body.customerPhone || "").trim();
    const customerEmail = String(body.customerEmail || "").trim();
    const productId = String(body.productId || "");
    const quantity = Math.max(1, Math.floor(Number(body.quantity || 1)));
    const requestType = body.requestType === "ORDER_REQUEST" ? "PENDING" : "ENQUIRY";
    const notes = String(body.notes || "").trim();

    if (!customerName || (!customerPhone && !customerEmail)) {
      return NextResponse.json(
        { error: "Your name and a phone number or email are required." },
        { status: 400 },
      );
    }

    const product = await prisma.product.findFirst({
      where: { id: productId, businessId: business.id, isAvailable: true },
    });
    if (!product) {
      return NextResponse.json({ error: "Selected product is unavailable." }, { status: 404 });
    }

    const unitPrice = Number((product.price * (1 - product.discountPercent / 100)).toFixed(2));
    const total = unitPrice * quantity;
    const orderNumber = `REQ-${Date.now().toString().slice(-6)}`;

    const order = await prisma.$transaction(async (tx) => {
      const cust = await tx.customer.create({
        data: {
          businessId: business.id,
          name: customerName,
          phone: customerPhone,
          email: customerEmail,
          notes: "Submitted via public online storefront",
          marketingConsent: Boolean(body.marketingConsent),
        },
      });

      const created = await tx.order.create({
        data: {
          businessId: business.id,
          orderNumber,
          customerId: cust.id,
          customerName,
          customerPhone,
          customerEmail,
          source: "STOREFRONT",
          status: requestType,
          paymentStatus: "UNPAID",
          subtotal: total,
          total,
          notes: notes || "Storefront enquiry / order request (payment settled directly with business)",
          items: {
            create: [
              {
                productId: product.id,
                productName: product.name,
                quantity,
                unitPrice,
                total,
              },
            ],
          },
        },
      });

      await tx.notification.create({
        data: {
          businessId: business.id,
          title: `New Storefront ${requestType === "ENQUIRY" ? "Enquiry" : "Order Request"} ${orderNumber}`,
          body: `${customerName} requested ${quantity}x ${product.name}.`,
          type: "ORDER",
          link: "/app/store",
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        ok: true,
        orderNumber: order.orderNumber,
        status: order.status,
        message:
          "Request submitted directly to the business owner. No online card payment was charged; the owner will confirm availability and payment details with you.",
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("Storefront POST error:", err);
    return NextResponse.json({ error: "Unable to submit storefront request." }, { status: 500 });
  }
}
