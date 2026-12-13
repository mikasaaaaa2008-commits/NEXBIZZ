import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import { safeJsonParse } from "@/lib/utils";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const trials = await prisma.trialProduct.findMany({
    where: { businessId: auth.business.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ trials, currency: auth.business.currency });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const trialPrice = Number(body.trialPrice);
    const trialQuantity = Math.max(1, Math.floor(Number(body.trialQuantity || 20)));
    const durationDays = Math.max(1, Math.floor(Number(body.durationDays || 14)));

    if (!name || !Number.isFinite(trialPrice) || trialPrice <= 0) {
      return NextResponse.json(
        { error: "Product name and valid trial price are required." },
        { status: 400 },
      );
    }

    const trial = await prisma.trialProduct.create({
      data: {
        businessId: auth.business.id,
        name,
        category: String(body.category || "Experimental Launch").trim(),
        description: String(body.description || "").trim(),
        trialQuantity,
        trialPrice,
        durationDays,
        status: "ACTIVE",
      },
    });

    return NextResponse.json({ trial }, { status: 201 });
  } catch (err) {
    console.error("Trial Lab POST error:", err);
    return NextResponse.json({ error: "Unable to create trial product." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const id = String(body.id || "");
  const existing = await prisma.trialProduct.findFirst({
    where: { id, businessId: auth.business.id },
  });
  if (!existing) return NextResponse.json({ error: "Trial product not found." }, { status: 404 });

  const action = String(body.action || "");
  if (action === "log_enquiry") {
    const updated = await prisma.trialProduct.update({
      where: { id: existing.id },
      data: { enquiriesCount: existing.enquiriesCount + 1 },
    });
    return NextResponse.json({ trial: updated });
  }

  if (action === "log_trial_order") {
    if (existing.trialOrdersCount >= existing.trialQuantity) {
      return NextResponse.json(
        { error: "Trial batch capacity reached. Launch to catalog or increase trial quantity." },
        { status: 400 },
      );
    }
    const updated = await prisma.trialProduct.update({
      where: { id: existing.id },
      data: { trialOrdersCount: existing.trialOrdersCount + 1 },
    });
    return NextResponse.json({ trial: updated });
  }

  if (action === "add_feedback") {
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
    const comment = String(body.comment || "").trim();
    const customer = String(body.customer || "Trial Customer").trim();
    if (!comment) {
      return NextResponse.json({ error: "Feedback comment is required." }, { status: 400 });
    }
    const list = safeJsonParse<{ customer: string; rating: number; comment: string }[]>(
      existing.feedbackJson,
      [],
    );
    const nextList = [{ customer, rating, comment }, ...list];
    const avgRating = Number(
      (nextList.reduce((s, f) => s + f.rating, 0) / nextList.length).toFixed(1),
    );
    const updated = await prisma.trialProduct.update({
      where: { id: existing.id },
      data: { feedbackJson: JSON.stringify(nextList), avgRating },
    });
    return NextResponse.json({ trial: updated });
  }

  if (action === "promote_to_catalog") {
    const [product, trial] = await prisma.$transaction([
      prisma.product.create({
        data: {
          businessId: auth.business.id,
          name: existing.name,
          category: existing.category,
          description: existing.description || "Graduated from Product Trial Lab",
          price: existing.trialPrice,
          costPrice: Number((existing.trialPrice * 0.45).toFixed(2)),
          stock: existing.trialQuantity,
          lowStockThreshold: 5,
          imageUrl: "/tiles/tile-trial.svg",
          isAvailable: true,
        },
      }),
      prisma.trialProduct.update({
        where: { id: existing.id },
        data: { status: "LAUNCHED" },
      }),
    ]);
    return NextResponse.json({ trial, product });
  }

  const updated = await prisma.trialProduct.update({
    where: { id: existing.id },
    data: {
      status: body.status ? String(body.status).toUpperCase() : existing.status,
    },
  });
  return NextResponse.json({ trial: updated });
}
