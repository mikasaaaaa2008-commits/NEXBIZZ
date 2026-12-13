import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { destroySession, getAuthContext, hashPassword, verifyPassword } from "@/lib/auth";
import { DEFAULT_APPEARANCE, sanitizeAppearance } from "@/lib/appearance";
import { slugify } from "@/lib/utils";

export async function GET(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  if (searchParams.get("export") === "1") {
    const [products, customers, orders, khata, invoices, trials, campaigns, competitors, rewards, reminders] =
      await Promise.all([
        prisma.product.findMany({ where: { businessId: auth.business.id } }),
        prisma.customer.findMany({ where: { businessId: auth.business.id } }),
        prisma.order.findMany({ where: { businessId: auth.business.id }, include: { items: true } }),
        prisma.khataEntry.findMany({ where: { businessId: auth.business.id } }),
        prisma.invoice.findMany({ where: { businessId: auth.business.id } }),
        prisma.trialProduct.findMany({ where: { businessId: auth.business.id } }),
        prisma.campaignDraft.findMany({ where: { businessId: auth.business.id } }),
        prisma.competitorInsight.findMany({ where: { businessId: auth.business.id } }),
        prisma.loyaltyReward.findMany({ where: { businessId: auth.business.id } }),
        prisma.reminder.findMany({ where: { businessId: auth.business.id } }),
      ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      user: { name: auth.user.name, email: auth.user.email, preferredLang: auth.user.preferredLang },
      business: auth.business,
      products,
      customers,
      orders,
      khata,
      invoices,
      trials,
      campaigns,
      competitors,
      rewards,
      reminders,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${auth.business.slug}-nexbiz-export.json"`,
      },
    });
  }

  return NextResponse.json({ user: auth.user, business: auth.business });
}

export async function PATCH(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();

    if (body.section === "appearance") {
      const sanitized = body.reset ? DEFAULT_APPEARANCE : sanitizeAppearance(body.appearance);
      await prisma.business.update({
        where: { id: auth.business.id },
        data: { themeSettings: JSON.stringify(sanitized) },
      });
      return NextResponse.json({ ok: true, appearance: sanitized });
    }

    if (body.section === "password") {
      if (auth.user.isDemo) {
        return NextResponse.json(
          { error: "Demo accounts cannot change passwords. Create your own account to manage security." },
          { status: 403 },
        );
      }
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");
      const userRow = await prisma.user.findUnique({ where: { id: auth.user.id } });
      if (!userRow || !verifyPassword(currentPassword, userRow.passwordHash)) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }
      if (newPassword.length < 8) {
        return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
      }
      await prisma.user.update({
        where: { id: auth.user.id },
        data: { passwordHash: hashPassword(newPassword) },
      });
      return NextResponse.json({ ok: true, message: "Password updated successfully." });
    }

    if (body.section === "profile") {
      const name = String(body.name || auth.user.name).trim();
      const phone = String(body.phone ?? auth.user.phone ?? "").trim();
      const preferredLang = ["en", "hi", "dg"].includes(body.preferredLang)
        ? body.preferredLang
        : auth.user.preferredLang;

      await prisma.user.update({
        where: { id: auth.user.id },
        data: { name, phone, preferredLang },
      });
      return NextResponse.json({ ok: true });
    }

    if (body.section === "notifications") {
      await prisma.business.update({
        where: { id: auth.business.id },
        data: { notificationPrefs: JSON.stringify(body.notificationPrefs || {}) },
      });
      return NextResponse.json({ ok: true });
    }

    // Default: business details update
    const nextName = String(body.businessName || auth.business.name).trim();
    const desiredSlug = body.slug ? slugify(String(body.slug)) : auth.business.slug;
    const conflict =
      desiredSlug !== auth.business.slug
        ? await prisma.business.findUnique({ where: { slug: desiredSlug } })
        : null;

    await prisma.business.update({
      where: { id: auth.business.id },
      data: {
        name: nextName,
        slug: conflict ? auth.business.slug : desiredSlug,
        category: String(body.category ?? auth.business.category).trim(),
        tagline: String(body.tagline ?? auth.business.tagline).trim(),
        description: String(body.description ?? auth.business.description).trim(),
        email: String(body.email ?? auth.business.email).trim(),
        phone: String(body.phone ?? auth.business.phone).trim(),
        address: String(body.address ?? auth.business.address).trim(),
        city: String(body.city ?? auth.business.city).trim(),
        state: String(body.state ?? auth.business.state).trim(),
        gstin: String(body.gstin ?? auth.business.gstin).trim(),
        currency: ["INR", "USD", "EUR", "GBP"].includes(body.currency)
          ? body.currency
          : auth.business.currency,
        logoUrl: body.logoUrl !== undefined ? body.logoUrl : auth.business.logoUrl,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Settings PATCH error:", err);
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}

export async function DELETE() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (auth.user.isDemo) {
    await destroySession();
    return NextResponse.json({ ok: true, message: "Demo session closed." });
  }

  await prisma.user.delete({ where: { id: auth.user.id } });
  await destroySession();
  return NextResponse.json({ ok: true, message: "Account and business workspace permanently deleted." });
}
