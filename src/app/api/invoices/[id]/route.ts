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
  const existing = await prisma.invoice.findFirst({
    where: { id, businessId: auth.business.id },
  });
  if (!existing) return NextResponse.json({ error: "Document not found" }, { status: 404 });

  const body = await req.json();
  const updated = await prisma.invoice.update({
    where: { id: existing.id },
    data: {
      paymentStatus: body.paymentStatus
        ? String(body.paymentStatus).toUpperCase()
        : existing.paymentStatus,
    },
  });

  return NextResponse.json({ invoice: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const deleted = await prisma.invoice.deleteMany({
    where: { id, businessId: auth.business.id },
  });
  if (deleted.count === 0) return NextResponse.json({ error: "Document not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
