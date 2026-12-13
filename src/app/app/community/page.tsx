"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Flag, Heart, MessageCircle, Plus, Send } from "lucide-react";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassSelect,
  GlassTextarea,
} from "@/components/glass/glass-primitives";
import { formatDate, safeJsonParse } from "@/lib/utils";

interface CommunityPost {
  id: string;
  authorName: string;
  businessName: string;
  businessCategory: string;
  type: string;
  title: string;
  content: string;
  likesCount: number;
  reportedCount: number;
  commentsJson: string;
  createdAt: string;
}

export default function CommunityPage() {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState("DISCUSSION");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [modNotice, setModNotice] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/community");
    if (res.ok) setPosts((await res.json()).posts || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createPost = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create", title, content, type }),
    });
    if (res.ok) {
      setModalOpen(false);
      setTitle("");
      setContent("");
      await load();
    }
  };

  const interact = async (postId: string, action: "like" | "comment" | "report", text?: string) => {
    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, action, text }),
    });
    const d = await res.json();
    if (action === "report" && d.message) setModNotice(d.message);
    if (action === "comment") setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-50">Business Community</h1>
          <p className="text-xs text-slate-400">
            Share product showcases, success stories, resources, and founder discussions with moderation protection.
          </p>
        </div>
        <GlassButton variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Post
        </GlassButton>
      </div>

      {modNotice && (
        <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100">
          {modNotice}
        </div>
      )}

      <div className="space-y-4">
        {posts.map((post) => {
          const comments = safeJsonParse<{ author: string; text: string; createdAt: string }[]>(
            post.commentsJson,
            [],
          );
          return (
            <GlassCard key={post.id} className="p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-100">{post.businessName}</span>
                    <GlassBadge>{post.type.replace("_", " ")}</GlassBadge>
                    <span className="text-[11px] text-slate-400">{post.businessCategory}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Posted by {post.authorName} · {formatDate(post.createdAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => interact(post.id, "report")}
                  title="Report post for moderation"
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-slate-400 hover:bg-white/5 hover:text-amber-200 cursor-pointer"
                >
                  <Flag className="h-3 w-3" />
                  Report
                </button>
              </div>

              <div>
                <h2 className="text-base font-semibold text-slate-50">{post.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{post.content}</p>
              </div>

              <div className="flex items-center gap-4 border-t border-white/10 pt-3 text-xs">
                <button
                  type="button"
                  onClick={() => interact(post.id, "like")}
                  className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <Heart className="h-3.5 w-3.5" />
                  {post.likesCount} Likes
                </button>
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <MessageCircle className="h-3.5 w-3.5" />
                  {comments.length} Comments
                </span>
              </div>

              {comments.length > 0 && (
                <div className="space-y-2 rounded-xl border border-white/5 bg-black/25 p-3">
                  {comments.map((c, idx) => (
                    <div key={idx} className="text-xs">
                      <span className="font-semibold text-slate-200">{c.author}:</span>{" "}
                      <span className="text-slate-300">{c.text}</span>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const txt = commentDrafts[post.id]?.trim();
                  if (txt) interact(post.id, "comment", txt);
                }}
                className="flex gap-2"
              >
                <GlassInput
                  value={commentDrafts[post.id] || ""}
                  onChange={(e) =>
                    setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                  }
                  placeholder="Write a helpful comment..."
                />
                <GlassButton type="submit" size="sm" variant="secondary">
                  <Send className="h-3.5 w-3.5" />
                </GlassButton>
              </form>
            </GlassCard>
          );
        })}
      </div>

      <GlassModal open={modalOpen} onClose={() => setModalOpen(false)} title="Share with the NEXBIZ Community">
        <form onSubmit={createPost} className="space-y-3.5">
          <GlassSelect value={type} onChange={(e) => setType(e.target.value)}>
            <option value="DISCUSSION">Discussion / Question</option>
            <option value="SHOWCASE">Product Showcase</option>
            <option value="SUCCESS_STORY">Success Story</option>
            <option value="RESOURCE">Practical Resource</option>
          </GlassSelect>
          <GlassInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Post headline" required />
          <GlassTextarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Share lessons, tips, or product story..." required />
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit" variant="primary">Publish Post</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
