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
  const existing = await prisma.khataEntry.findFirst({
    where: { id, businessId: auth.business.id },
  });
  if (!existing) return NextResponse.json({ error: "Entry not found" }, { status: 404 });

  const body = await req.json();
  const nextStatus = body.status ? String(body.status).toUpperCase() : existing.status;

  // When settling a receivable or payable, record corresponding income/expense or update status
  const updated = await prisma.khataEntry.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      notes: body.notes !== undefined ? String(body.notes) : existing.notes,
      ...(nextStatus === "SETTLED" && existing.type === "RECEIVABLE" ? { type: "INCOME" } : {}),
      ...(nextStatus === "SETTLED" && existing.type === "PAYABLE" ? { type: "EXPENSE" } : {}),
    },
  });

  return NextResponse.json({ entry: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const deleted = await prisma.khataEntry.deleteMany({
    where: { id, businessId: auth.business.id },
  });
  if (deleted.count === 0) return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
