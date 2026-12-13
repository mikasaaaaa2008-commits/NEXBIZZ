"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { GlassButton, GlassInput, GlassSelect } from "@/components/glass/glass-primitives";

const BUSINESS_CATEGORIES = [
  "Retail & Local Commerce",
  "Home Bakery & Food Kitchen",
  "Apparel, Boutique & Handloom",
  "Beauty, Wellness & Salon",
  "Artisan Crafts & Gifting",
  "Freelance & Professional Services",
  "Electronics & Repairs",
  "Other Independent Business",
];

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState(BUSINESS_CATEGORIES[0]);
  const [currency, setCurrency] = useState("INR");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (name.trim().length < 2) return setError("Please enter your full name.");
    if (businessName.trim().length < 2) return setError("Please enter your business name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError("Please enter a valid email address.");
    }
    if (password.length < 8) {
      return setError("Password must be at least 8 characters.");
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, businessName, category, currency, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create account.");
        return;
      }
      setSuccess(`Workspace created for ${businessName}. Redirecting...`);
      router.push("/app");
    } catch {
      setError("Network error while creating workspace.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Start your business on NEXBIZ"
      subtitle="Create your private, isolated workspace in under a minute."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-name" className="mb-1 block text-xs font-medium text-slate-300">
              Your Full Name
            </label>
            <GlassInput
              id="signup-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              required
            />
          </div>
          <div>
            <label htmlFor="signup-biz" className="mb-1 block text-xs font-medium text-slate-300">
              Business Name
            </label>
            <GlassInput
              id="signup-biz"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Studio Craft Co."
              required
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="signup-cat" className="mb-1 block text-xs font-medium text-slate-300">
              Business Category
            </label>
            <GlassSelect
              id="signup-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {BUSINESS_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </GlassSelect>
          </div>
          <div>
            <label htmlFor="signup-cur" className="mb-1 block text-xs font-medium text-slate-300">
              Currency
            </label>
            <GlassSelect
              id="signup-cur"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </GlassSelect>
          </div>
        </div>

        <div>
          <label htmlFor="signup-email" className="mb-1 block text-xs font-medium text-slate-300">
            Email address
          </label>
          <GlassInput
            id="signup-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@yourbusiness.com"
            required
          />
        </div>

        <div>
          <label htmlFor="signup-password" className="mb-1 block text-xs font-medium text-slate-300">
            Password (minimum 8 characters)
          </label>
          <div className="relative">
            <GlassInput
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4" />
            {success}
          </div>
        )}

        <GlassButton type="submit" variant="primary" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating Workspace...
            </>
          ) : (
            "Create Business Workspace"
          )}
        </GlassButton>

        <p className="text-center text-xs text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-slate-200 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
