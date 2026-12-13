import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import { safeJsonParse } from "@/lib/utils";
import { seedSweetCrumbsData } from "@/lib/demo-template";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Ensure initial community showcase posts exist
  if ((await prisma.communityPost.count()) === 0) {
    await seedSweetCrumbsData();
  }

  const posts = await prisma.communityPost.findMany({
    where: { isHidden: false },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const action = String(body.action || "create");

    if (action === "create") {
      const title = String(body.title || "").trim();
      const content = String(body.content || "").trim();
      const type = String(body.type || "DISCUSSION").toUpperCase();
      if (!title || !content) {
        return NextResponse.json({ error: "Title and post content are required." }, { status: 400 });
      }
      const post = await prisma.communityPost.create({
        data: {
          businessId: auth.business.id,
          authorName: auth.user.name,
          businessName: auth.business.name,
          businessCategory: auth.business.category,
          type,
          title,
          content,
        },
      });
      return NextResponse.json({ post }, { status: 201 });
    }

    const postId = String(body.postId || "");
    const post = await prisma.communityPost.findUnique({ where: { id: postId } });
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

    if (action === "like") {
      const updated = await prisma.communityPost.update({
        where: { id: post.id },
        data: { likesCount: { increment: 1 } },
      });
      return NextResponse.json({ post: updated });
    }

    if (action === "comment") {
      const text = String(body.text || "").trim();
      if (!text) return NextResponse.json({ error: "Comment cannot be empty." }, { status: 400 });
      const comments = safeJsonParse<{ author: string; text: string; createdAt: string }[]>(
        post.commentsJson,
        [],
      );
      comments.push({
        author: `${auth.user.name} (${auth.business.name})`,
        text,
        createdAt: new Date().toISOString(),
      });
      const updated = await prisma.communityPost.update({
        where: { id: post.id },
        data: { commentsJson: JSON.stringify(comments) },
      });
      return NextResponse.json({ post: updated });
    }

    if (action === "report") {
      const nextCount = post.reportedCount + 1;
      const updated = await prisma.communityPost.update({
        where: { id: post.id },
        data: {
          reportedCount: nextCount,
          isHidden: nextCount >= 3,
        },
      });
      return NextResponse.json({
        post: updated,
        message: "Report logged for community moderation review.",
      });
    }

    return NextResponse.json({ error: "Unsupported community action" }, { status: 400 });
  } catch (err) {
    console.error("Community POST error:", err);
    return NextResponse.json({ error: "Unable to process community request." }, { status: 500 });
  }
}
