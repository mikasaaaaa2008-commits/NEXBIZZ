import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const invoices = await prisma.invoice.findMany({
    where: { businessId: auth.business.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ invoices, business: auth.business });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const docType = String(body.docType || "INVOICE").toUpperCase();
    const partyName = String(body.partyName || "").trim();
    const items = Array.isArray(body.items) ? body.items : [];
    const taxRate = Math.max(0, Math.min(50, Number(body.taxRate || 0)));
    const discountAmount = Math.max(0, Number(body.discountAmount || 0));

    if (!partyName) return NextResponse.json({ error: "Customer or party name is required." }, { status: 400 });
    if (items.length === 0) {
      return NextResponse.json({ error: "Add at least one line item." }, { status: 400 });
    }

    const cleanItems = items.map((it: { name?: string; qty?: number; price?: number }) => ({
      name: String(it.name || "Item").trim(),
      qty: Math.max(1, Number(it.qty || 1)),
      price: Math.max(0, Number(it.price || 0)),
    }));

    const subtotal = cleanItems.reduce((s: number, it: { qty: number; price: number }) => s + it.qty * it.price, 0);
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxAmount = Number(((taxable * taxRate) / 100).toFixed(2));
    const total = Number((taxable + taxAmount).toFixed(2));

    const prefix =
      docType === "RECEIPT"
        ? "REC"
        : docType === "QUOTATION"
          ? "QUO"
          : docType === "PURCHASE"
            ? "PUR"
            : "INV";

    const invoice = await prisma.invoice.create({
      data: {
        businessId: auth.business.id,
        invoiceNumber: String(body.invoiceNumber || `${prefix}-${Date.now().toString().slice(-6)}`),
        docType,
        partyName,
        partyEmail: String(body.partyEmail || "").trim(),
        partyPhone: String(body.partyPhone || "").trim(),
        partyAddress: String(body.partyAddress || "").trim(),
        issueDate: body.issueDate ? new Date(body.issueDate) : new Date(),
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        itemsJson: JSON.stringify(cleanItems),
        subtotal,
        taxRate,
        taxAmount,
        discountAmount,
        total,
        paymentStatus: String(body.paymentStatus || "PENDING").toUpperCase(),
        notes: String(body.notes || "").trim(),
      },
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (err) {
    console.error("Invoice POST error:", err);
    return NextResponse.json({ error: "Unable to generate invoice." }, { status: 500 });
  }
}
