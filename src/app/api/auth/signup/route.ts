import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { DEFAULT_APPEARANCE } from "@/lib/appearance";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const businessName = String(body.businessName || "").trim();
    const category = String(body.category || "Retail & Local Commerce").trim();
    const currency = String(body.currency || "INR").trim();

    if (name.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters long." }, { status: 400 });
    }
    if (businessName.length < 2) {
      return NextResponse.json({ error: "Please enter your business name." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const baseSlug = slugify(businessName);
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.business.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hashPassword(password),
        role: "OWNER",
        preferredLang: "en",
        authProvider: "credentials",
        isDemo: false,
      },
    });

    const business = await prisma.business.create({
      data: {
        ownerId: user.id,
        name: businessName,
        slug,
        category,
        email,
        currency: ["INR", "USD", "EUR", "GBP"].includes(currency) ? currency : "INR",
        isDemo: false,
        plan: "FREE",
        themeSettings: JSON.stringify(DEFAULT_APPEARANCE),
        notificationPrefs: JSON.stringify({
          lowStock: true,
          pendingPayments: true,
          newOrders: true,
          festivalReminders: true,
        }),
      },
    });

    await prisma.notification.create({
      data: {
        businessId: business.id,
        title: `Welcome to NEXBIZ, ${name}!`,
        body: `Your workspace for ${businessName} is ready. Add your first product or record a Smart Khata entry to unlock live insights.`,
        type: "INFO",
        link: "/app",
      },
    });

    await createSession(user.id, business.id, true);

    return NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email },
      business: { id: business.id, name: business.name, slug: business.slug },
    });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "Unable to create account right now." }, { status: 500 });
  }
}
