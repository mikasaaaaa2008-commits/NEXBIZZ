"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Sparkles } from "lucide-react";
import AuroraBackground from "@/components/ui/aurora-background";
import { NexbizLogo } from "@/components/brand/nexbiz-logo";
import { GlassButton, GlassCard, GlassModal } from "@/components/glass/glass-primitives";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.7-5.4 3.7-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.2 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.4 7.4l3.2 2.3C7.4 7.5 9.5 6 12 6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.2 14.6 2.3 12 2.3 8.2 2.3 5 4.4 3.4 7.4z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.7c2.5 0 4.6-.8 6.2-2.2l-2.9-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.6-1.7-5.4-4l-3.2 2.5C5 19.6 8.2 21.7 12 21.7z"
      />
      <path
        fill="#4285F4"
        d="M21.3 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1.1 2.4-2.1 3l2.9 2.4c1.7-1.6 3.1-4.1 3.1-7.7z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-slate-100" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [providers, setProviders] = useState({ googleConfigured: false, appleConfigured: false });
  const [oauthNotice, setOauthNotice] = useState<{
    open: boolean;
    provider: "Google" | "Apple" | null;
  }>({ open: false, provider: null });
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.providers) setProviders(d.providers);
      })
      .catch(() => null);
  }, []);

  const handleSocial = (provider: "google" | "apple") => {
    const isConfigured =
      provider === "google" ? providers.googleConfigured : providers.appleConfigured;
    if (isConfigured) {
      window.location.href = `/api/auth/oauth/${provider}`;
      return;
    }
    setOauthNotice({ open: true, provider: provider === "google" ? "Google" : "Apple" });
  };

  const handleDemo = async () => {
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST", body: JSON.stringify({}) });
      if (res.ok) router.push("/app");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <AuroraBackground className="min-h-screen px-4 py-8 sm:px-6" starCount={36}>
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <NexbizLogo size="sm" />
        </div>

        <GlassCard variant="elevated" className="p-6 sm:p-8">
          <div className="mb-6 space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50">{title}</h1>
            <p className="text-xs leading-relaxed text-slate-400">{subtitle}</p>
          </div>

          {children}

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-slate-500">
            <span className="h-px flex-1 bg-white/10" />
            <span>or continue with</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <GlassButton type="button" variant="secondary" onClick={() => handleSocial("google")}>
              <GoogleIcon />
              <span>Google</span>
            </GlassButton>
            <GlassButton type="button" variant="secondary" onClick={() => handleSocial("apple")}>
              <AppleIcon />
              <span>Apple</span>
            </GlassButton>
          </div>

          <div className="mt-4 border-t border-white/10 pt-4">
            <GlassButton
              type="button"
              variant="ghost"
              className="w-full border border-white/10 bg-white/[0.03] text-xs text-slate-200"
              onClick={handleDemo}
              disabled={demoLoading}
            >
              <Sparkles className="h-3.5 w-3.5 text-slate-300" />
              {demoLoading
                ? "Opening Sweet Crumbs Bakery Demo..."
                : "Continue with Demo Account (Sweet Crumbs Bakery)"}
            </GlassButton>
          </div>
        </GlassCard>
      </div>

      <GlassModal
        open={oauthNotice.open}
        onClose={() => setOauthNotice({ open: false, provider: null })}
        title={`${oauthNotice.provider} OAuth Setup Required`}
        subtitle="Authentic demonstration notice — no fake OAuth login is performed."
      >
        <div className="space-y-4 text-sm text-slate-300">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <strong>{oauthNotice.provider} OAuth credentials</strong> are not configured in{" "}
              <code>.env</code> yet. NEXBIZ never collects third-party passwords directly or simulates a fake OAuth sign-in.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs text-slate-300">
            {oauthNotice.provider === "Google"
              ? "GOOGLE_CLIENT_ID=...\nGOOGLE_CLIENT_SECRET=..."
              : "APPLE_CLIENT_ID=...\nAPPLE_TEAM_ID=...\nAPPLE_KEY_ID=...\nAPPLE_PRIVATE_KEY=..."}
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => setOauthNotice({ open: false, provider: null })}
            >
              Close
            </GlassButton>
            <GlassButton variant="primary" size="sm" onClick={handleDemo} disabled={demoLoading}>
              Use Isolated Demo Bakery Instead
            </GlassButton>
          </div>
        </div>
      </GlassModal>
    </AuroraBackground>
  );
}
