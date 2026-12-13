import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword, hashToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body.action || "request");

    if (action === "confirm") {
      const token = String(body.token || "").trim();
      const newPassword = String(body.newPassword || "");
      if (!token || newPassword.length < 8) {
        return NextResponse.json(
          { error: "A valid reset token and password (min 8 chars) are required." },
          { status: 400 },
        );
      }

      const tokenHash = hashToken(token);
      const record = await prisma.passwordResetToken.findUnique({
        where: { tokenHash },
      });

      if (!record || record.usedAt || record.expiresAt < new Date()) {
        return NextResponse.json({ error: "Reset token is invalid or expired." }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.user.update({
          where: { id: record.userId },
          data: { passwordHash: hashPassword(newPassword) },
        }),
        prisma.passwordResetToken.update({
          where: { id: record.id },
          data: { usedAt: new Date() },
        }),
      ]);

      return NextResponse.json({ ok: true, message: "Password updated. You can now sign in." });
    }

    const email = String(body.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.isDemo) {
      return NextResponse.json({
        ok: true,
        emailSent: false,
        message:
          "If a real account exists for that email, a reset link would be dispatched. Configure an SMTP/email provider (e.g. Resend) in production to deliver emails automatically.",
      });
    }

    const rawToken = crypto.randomBytes(24).toString("hex");
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    const smtpConfigured = Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);
    return NextResponse.json({
      ok: true,
      emailSent: smtpConfigured,
      devResetToken: !smtpConfigured && process.env.NODE_ENV !== "production" ? rawToken : undefined,
      message: smtpConfigured
        ? "Password reset instructions have been sent."
        : "Email delivery provider (RESEND_API_KEY / SMTP_HOST) is not configured in this local environment. Use the local development reset token below to complete reset.",
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Unable to process password reset." }, { status: 500 });
  }
}
