import { NextResponse } from "next/server";
import { getOAuthProviderStatus } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ provider: string }> },
) {
  const { provider } = await context.params;
  const status = getOAuthProviderStatus();

  if (provider === "google") {
    if (!status.googleConfigured) {
      return NextResponse.json(
        {
          configured: false,
          provider: "Google",
          requiredEnvVars: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
          message:
            "Google OAuth credentials are not configured in this deployment. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env (or use email signup / the Demo Bakery login).",
        },
        { status: 501 },
      );
    }
    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
    ).replace(/\/$/, "");
    const redirectUri = `${baseUrl}/api/auth/oauth/google/callback`;
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    return NextResponse.redirect(url.toString());
  }

  if (provider === "apple") {
    if (!status.appleConfigured) {
      return NextResponse.json(
        {
          configured: false,
          provider: "Apple",
          requiredEnvVars: ["APPLE_CLIENT_ID", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"],
          message:
            "Sign in with Apple credentials are not configured in this deployment. Add APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, and APPLE_PRIVATE_KEY to .env (or use email signup / the Demo Bakery login).",
        },
        { status: 501 },
      );
    }
    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
    ).replace(/\/$/, "");
    const redirectUri = `${baseUrl}/api/auth/oauth/apple/callback`;
    const url = new URL("https://appleid.apple.com/auth/authorize");
    url.searchParams.set("client_id", process.env.APPLE_CLIENT_ID!);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "name email");
    url.searchParams.set("response_mode", "form_post");
    return NextResponse.redirect(url.toString());
  }

  return NextResponse.json({ error: "Unsupported provider" }, { status: 400 });
}
