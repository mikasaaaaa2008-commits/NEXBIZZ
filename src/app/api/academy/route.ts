import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const progress = await prisma.academyProgress.findMany({
    where: { userId: auth.user.id },
  });

  return NextResponse.json({ progress });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const moduleSlug = String(body.moduleSlug || "").trim();
    const completed = Boolean(body.completed);
    const quizScore = Math.max(0, Math.min(100, Math.floor(Number(body.quizScore || 0))));

    if (!moduleSlug) return NextResponse.json({ error: "Module slug required." }, { status: 400 });

    const record = await prisma.academyProgress.upsert({
      where: {
        userId_moduleSlug: {
          userId: auth.user.id,
          moduleSlug,
        },
      },
      update: { completed, quizScore },
      create: {
        businessId: auth.business.id,
        userId: auth.user.id,
        moduleSlug,
        completed,
        quizScore,
      },
    });

    return NextResponse.json({ record });
  } catch (err) {
    console.error("Academy POST error:", err);
    return NextResponse.json({ error: "Unable to update lesson progress." }, { status: 500 });
  }
}
