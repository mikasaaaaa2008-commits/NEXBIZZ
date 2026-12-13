import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth";
import { computeBusinessOverview } from "@/lib/analytics-engine";

export async function GET(req: Request) {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "all";
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const overview = await computeBusinessOverview(auth.business.id, range, from, to);

  return NextResponse.json({
    business: auth.business,
    isDemo: auth.business.isDemo,
    range,
    ...overview,
  });
}
