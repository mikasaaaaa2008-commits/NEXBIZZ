import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const drafts = await prisma.campaignDraft.findMany({
    where: { businessId: auth.business.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ drafts, currency: auth.business.currency });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const headline = String(body.headline || "").trim();
    const caption = String(body.caption || "").trim();

    if (!title || !headline || !caption) {
      return NextResponse.json(
        { error: "Title, headline, and caption are required." },
        { status: 400 },
      );
    }

    const draft = await prisma.campaignDraft.create({
      data: {
        businessId: auth.business.id,
        title,
        channel: String(body.channel || "INSTAGRAM").toUpperCase(),
        festival: String(body.festival || "").trim(),
        headline,
        caption,
        bannerTheme: String(body.bannerTheme || "graphite").trim(),
        targetAudience: String(body.targetAudience || "").trim(),
        budget: Math.max(0, Number(body.budget || 0)),
        scheduledDate: body.scheduledDate ? new Date(body.scheduledDate) : null,
        status: body.status === "SCHEDULED_LOCAL" ? "SCHEDULED_LOCAL" : "DRAFT",
      },
    });

    return NextResponse.json({ draft }, { status: 201 });
  } catch (err) {
    console.error("Promotions POST error:", err);
    return NextResponse.json({ error: "Unable to save campaign draft." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  await prisma.campaignDraft.deleteMany({ where: { id, businessId: auth.business.id } });
  return NextResponse.json({ ok: true });
}
