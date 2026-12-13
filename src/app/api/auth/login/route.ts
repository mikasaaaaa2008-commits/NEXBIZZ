import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const rememberMe = Boolean(body.rememberMe);

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { businesses: { orderBy: { createdAt: "asc" }, take: 1 } },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const business = user.businesses[0];
    if (!business) {
      return NextResponse.json({ error: "No business workspace linked to this account." }, { status: 404 });
    }

    await createSession(user.id, business.id, rememberMe);

    return NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email, isDemo: user.isDemo },
      business: { id: business.id, name: business.name, slug: business.slug },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
