import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [rewards, customers] = await Promise.all([
    prisma.loyaltyReward.findMany({
      where: { businessId: auth.business.id },
      orderBy: { pointsCost: "asc" },
    }),
    prisma.customer.findMany({
      where: { businessId: auth.business.id },
      include: { orders: { select: { id: true, total: true, createdAt: true } } },
      orderBy: { loyaltyPoints: "desc" },
    }),
  ]);

  return NextResponse.json({ rewards, customers, currency: auth.business.currency });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const action = String(body.action || "create_reward");

  if (action === "create_reward") {
    const title = String(body.title || "").trim();
    const pointsCost = Math.max(10, Math.floor(Number(body.pointsCost || 100)));
    if (!title) return NextResponse.json({ error: "Reward title is required." }, { status: 400 });

    const reward = await prisma.loyaltyReward.create({
      data: {
        businessId: auth.business.id,
        title,
        pointsCost,
        description: String(body.description || "").trim(),
      },
    });
    return NextResponse.json({ reward }, { status: 201 });
  }

  if (action === "redeem") {
    const customerId = String(body.customerId || "");
    const rewardId = String(body.rewardId || "");
    const [customer, reward] = await Promise.all([
      prisma.customer.findFirst({ where: { id: customerId, businessId: auth.business.id } }),
      prisma.loyaltyReward.findFirst({ where: { id: rewardId, businessId: auth.business.id } }),
    ]);
    if (!customer || !reward) {
      return NextResponse.json({ error: "Customer or reward not found." }, { status: 404 });
    }
    if (customer.loyaltyPoints < reward.pointsCost) {
      return NextResponse.json(
        { error: `${customer.name} needs ${reward.pointsCost - customer.loyaltyPoints} more points.` },
        { status: 400 },
      );
    }

    const nextPts = customer.loyaltyPoints - reward.pointsCost;
    const [updatedCustomer] = await prisma.$transaction([
      prisma.customer.update({
        where: { id: customer.id },
        data: { loyaltyPoints: nextPts },
      }),
      prisma.loyaltyReward.update({
        where: { id: reward.id },
        data: { redemptionsCount: { increment: 1 } },
      }),
    ]);

    return NextResponse.json({ customer: updatedCustomer });
  }

  if (action === "prepare_reminder") {
    const customerId = String(body.customerId || "");
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, businessId: auth.business.id },
    });
    if (!customer) return NextResponse.json({ error: "Customer not found." }, { status: 404 });

    // Strict consent rule: Never prepare/send marketing messages without customer consent
    if (!customer.marketingConsent) {
      return NextResponse.json(
        {
          error: `${customer.name} has not opted in to marketing consent. Obtain explicit consent before sending reward reminders.`,
        },
        { status: 403 },
      );
    }

    const reminder = await prisma.reminder.create({
      data: {
        businessId: auth.business.id,
        title: `Send reward reminder to ${customer.name} (${customer.loyaltyPoints} pts available)`,
        category: "Loyalty",
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdBy: "USER",
      },
    });
    return NextResponse.json({ reminder });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
