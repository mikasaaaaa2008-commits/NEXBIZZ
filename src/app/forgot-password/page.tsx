"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GlassButton, GlassInput } from "@/components/glass/glass-primitives";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [devToken, setDevToken] = useState("");
  const [error, setError] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Request failed.");
      setMessage(data.message);
      if (data.devResetToken) {
        setDevToken(data.devResetToken);
        setToken(data.devResetToken);
        setStep("confirm");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Reset failed.");
      setMessage(data.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset Password"
      subtitle="Recover access to your NEXBIZ business account."
    >
      {step === "request" ? (
        <form onSubmit={handleRequest} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="mb-1 block text-xs font-medium text-slate-300">
              Account Email
            </label>
            <GlassInput
              id="reset-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@yourbusiness.com"
              required
            />
          </div>
          {error && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-xl border border-slate-300/20 bg-white/5 px-3 py-2 text-xs text-slate-200">
              {message}
            </div>
          )}
          <GlassButton type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Request Password Reset"}
          </GlassButton>
          <div className="flex justify-between text-xs text-slate-400">
            <button type="button" onClick={() => setStep("confirm")} className="hover:text-white cursor-pointer">
              Already have a reset token?
            </button>
            <Link href="/login" className="hover:text-white">
              Back to Login
            </Link>
          </div>
        </form>
      ) : (
        <form onSubmit={handleConfirm} className="space-y-4">
          {devToken && (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-100">
              Local dev token auto-filled (since email SMTP is unconfigured):{" "}
              <code className="break-all">{devToken}</code>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Reset Token</label>
            <GlassInput value={token} onChange={(e) => setToken(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              New Password (min 8 chars)
            </label>
            <GlassInput
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          {error && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}
          {message && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              {message}
            </div>
          )}
          <GlassButton type="submit" variant="primary" className="w-full" disabled={loading}>
            Confirm New Password
          </GlassButton>
          <div className="text-center text-xs">
            <Link href="/login" className="text-slate-300 hover:underline">
              Return to Sign In
            </Link>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
