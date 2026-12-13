import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [reminders, notifications] = await Promise.all([
    prisma.reminder.findMany({
      where: { businessId: auth.business.id },
      orderBy: [{ isDone: "asc" }, { createdAt: "desc" }],
    }),
    prisma.notification.findMany({
      where: { businessId: auth.business.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return NextResponse.json({ reminders, notifications });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  if (body.action === "mark_notifications_read") {
    await prisma.notification.updateMany({
      where: { businessId: auth.business.id, isRead: false },
      data: { isRead: true },
    });
    return NextResponse.json({ ok: true });
  }

  const title = String(body.title || "").trim();
  if (!title) return NextResponse.json({ error: "Reminder title is required." }, { status: 400 });

  const reminder = await prisma.reminder.create({
    data: {
      businessId: auth.business.id,
      title,
      category: String(body.category || "General").trim(),
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      createdBy: body.createdBy === "JARVIS" ? "JARVIS" : "USER",
    },
  });
  return NextResponse.json({ reminder }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const id = String(body.id || "");
  const existing = await prisma.reminder.findFirst({
    where: { id, businessId: auth.business.id },
  });
  if (!existing) return NextResponse.json({ error: "Reminder not found" }, { status: 404 });

  const updated = await prisma.reminder.update({
    where: { id: existing.id },
    data: { isDone: Boolean(body.isDone) },
  });
  return NextResponse.json({ reminder: updated });
}
