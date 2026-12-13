import { NextResponse } from "next/server";
import { getAuthContext, getOAuthProviderStatus } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  const providers = getOAuthProviderStatus();

  if (!auth) {
    return NextResponse.json({ authenticated: false, providers }, { status: 200 });
  }

  return NextResponse.json({
    authenticated: true,
    user: auth.user,
    business: auth.business,
    providers,
  });
}
