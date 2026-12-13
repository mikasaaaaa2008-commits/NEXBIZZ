import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [insights, products] = await Promise.all([
    prisma.competitorInsight.findMany({
      where: { businessId: auth.business.id },
      orderBy: { observedAt: "desc" },
    }),
    prisma.product.findMany({
      where: { businessId: auth.business.id },
      select: { id: true, name: true, category: true, price: true },
    }),
  ]);

  return NextResponse.json({ insights, products, currency: auth.business.currency });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const competitorName = String(body.competitorName || "").trim();
    const productName = String(body.productName || "").trim();
    const publicPrice = Number(body.publicPrice);

    if (!competitorName || !productName || !Number.isFinite(publicPrice) || publicPrice <= 0) {
      return NextResponse.json(
        { error: "Competitor name, product, and valid observed public price are required." },
        { status: 400 },
      );
    }

    const insight = await prisma.competitorInsight.create({
      data: {
        businessId: auth.business.id,
        competitorName,
        category: String(body.category || "General").trim(),
        productName,
        publicPrice,
        promotionNote: String(body.promotionNote || "").trim(),
        positioning: String(body.positioning || "Mid-market").trim(),
        sourceUrl: String(body.sourceUrl || "").trim(),
        observedAt: body.observedAt ? new Date(body.observedAt) : new Date(),
        opportunityNote: String(body.opportunityNote || "").trim(),
      },
    });

    return NextResponse.json({ insight }, { status: 201 });
  } catch (err) {
    console.error("Competitors POST error:", err);
    return NextResponse.json({ error: "Failed to save competitor benchmark." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  await prisma.competitorInsight.deleteMany({ where: { id, businessId: auth.business.id } });
  return NextResponse.json({ ok: true });
}
