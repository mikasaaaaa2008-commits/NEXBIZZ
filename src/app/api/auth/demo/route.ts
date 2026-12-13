import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, getDemoCookieSlug, setDemoCookieSlug } from "@/lib/auth";
import { seedSweetCrumbsData } from "@/lib/demo-template";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const resetRequested = body?.action === "reset";

    // Ensure canonical showcase business also exists for public /store/sweet-crumbs-bakery
    await seedSweetCrumbsData();

    let sandboxSlug = await getDemoCookieSlug();
    if (resetRequested && sandboxSlug && sandboxSlug !== "sweet-crumbs-bakery") {
      const oldBiz = await prisma.business.findUnique({ where: { slug: sandboxSlug } });
      if (oldBiz?.isDemo) {
        await prisma.user.delete({ where: { id: oldBiz.ownerId } }).catch(() => null);
      }
      sandboxSlug = null;
    }

    let business = sandboxSlug
      ? await prisma.business.findUnique({ where: { slug: sandboxSlug } })
      : null;

    if (!business) {
      const token = crypto.randomBytes(4).toString("hex");
      const slug = `sweet-crumbs-demo-${token}`;
      const ownerEmail = `demo.${token}@sweetcrumbs.nexbiz.app`;
      business = await seedSweetCrumbsData({
        slug,
        ownerEmail,
        name: "Sweet Crumbs Bakery (Demo)",
      });
      await setDemoCookieSlug(business.slug);
    }

    await createSession(business.ownerId, business.id, false);

    return NextResponse.json({
      ok: true,
      business: { id: business.id, name: business.name, slug: business.slug },
      isolated: true,
    });
  } catch (err) {
    console.error("Demo launch error:", err);
    return NextResponse.json({ error: "Unable to launch Sweet Crumbs Bakery demo." }, { status: 500 });
  }
}
