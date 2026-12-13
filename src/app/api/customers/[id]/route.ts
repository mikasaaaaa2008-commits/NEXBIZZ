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
  const existing = await prisma.customer.findFirst({
    where: { id, businessId: auth.business.id },
  });
  if (!existing) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

  const body = await req.json();
  const points =
    body.loyaltyPoints !== undefined
      ? Math.max(0, Math.floor(Number(body.loyaltyPoints)))
      : existing.loyaltyPoints;

  let tier = existing.loyaltyTier;
  if (points >= 800) tier = "PLATINUM";
  else if (points >= 500) tier = "GOLD";
  else if (points >= 250) tier = "SILVER";
  else tier = "BRONZE";

  const updated = await prisma.customer.update({
    where: { id: existing.id },
    data: {
      name: body.name !== undefined ? String(body.name).trim() : existing.name,
      email: body.email !== undefined ? String(body.email).trim() : existing.email,
      phone: body.phone !== undefined ? String(body.phone).trim() : existing.phone,
      city: body.city !== undefined ? String(body.city).trim() : existing.city,
      notes: body.notes !== undefined ? String(body.notes).trim() : existing.notes,
      marketingConsent:
        body.marketingConsent !== undefined
          ? Boolean(body.marketingConsent)
          : existing.marketingConsent,
      loyaltyPoints: points,
      loyaltyTier: body.loyaltyTier ? String(body.loyaltyTier).toUpperCase() : tier,
    },
  });

  return NextResponse.json({ customer: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const deleted = await prisma.customer.deleteMany({
    where: { id, businessId: auth.business.id },
  });
  if (deleted.count === 0) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
