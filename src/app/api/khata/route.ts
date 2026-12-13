import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const status = searchParams.get("status");
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const entries = await prisma.khataEntry.findMany({
    where: {
      businessId: auth.business.id,
      ...(type && type !== "ALL" ? { type } : {}),
      ...(status && status !== "ALL" ? { status } : {}),
    },
    orderBy: { occurredAt: "desc" },
  });

  const filtered = q
    ? entries.filter(
        (e) =>
          e.partyName.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.notes.toLowerCase().includes(q),
      )
    : entries;

  const totals = {
    income: entries.filter((e) => e.type === "INCOME").reduce((s, e) => s + e.amount, 0),
    expense: entries.filter((e) => e.type === "EXPENSE").reduce((s, e) => s + e.amount, 0),
    receivable: entries
      .filter((e) => e.type === "RECEIVABLE" && e.status !== "SETTLED")
      .reduce((s, e) => s + e.amount, 0),
    payable: entries
      .filter((e) => e.type === "PAYABLE" && e.status !== "SETTLED")
      .reduce((s, e) => s + e.amount, 0),
  };

  return NextResponse.json({ entries: filtered, totals, currency: auth.business.currency });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const type = String(body.type || "INCOME").toUpperCase();
    const partyType = String(body.partyType || "GENERAL").toUpperCase();
    const partyName = String(body.partyName || "").trim();
    const category = String(body.category || "General").trim();
    const amount = Number(body.amount);
    const status = String(body.status || (type === "RECEIVABLE" || type === "PAYABLE" ? "PENDING" : "SETTLED")).toUpperCase();
    const paymentMode = String(body.paymentMode || "UPI").toUpperCase();
    const notes = String(body.notes || "").trim();
    const occurredAt = body.occurredAt ? new Date(body.occurredAt) : new Date();
    const dueDate = body.dueDate ? new Date(body.dueDate) : null;

    if (!["INCOME", "EXPENSE", "RECEIVABLE", "PAYABLE"].includes(type)) {
      return NextResponse.json({ error: "Invalid entry type." }, { status: 400 });
    }
    if (!partyName) {
      return NextResponse.json({ error: "Party or description name is required." }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Amount must be greater than zero." }, { status: 400 });
    }

    const entry = await prisma.khataEntry.create({
      data: {
        businessId: auth.business.id,
        type,
        partyType,
        partyName,
        category,
        amount,
        status,
        paymentMode,
        notes,
        occurredAt: Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt,
        dueDate: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("Khata POST error:", err);
    return NextResponse.json({ error: "Failed to save Smart Khata entry." }, { status: 500 });
  }
}
