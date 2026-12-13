"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Palette,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
} from "lucide-react";
import {
  AppearanceSettings,
  appearanceToCssVars,
  DEFAULT_APPEARANCE,
} from "@/lib/appearance";
import { LANGUAGES, SupportedLang } from "@/lib/i18n";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassSelect,
  GlassTextarea,
} from "@/components/glass/glass-primitives";
import { useWorkspace } from "@/components/shell/workspace-context";

export default function SettingsAndAppearancePage() {
  const router = useRouter();
  const { user, business, appearance, lang, setAppearancePreview, setLang, refreshWorkspace } =
    useWorkspace();

  const [tab, setTab] = useState<"studio" | "business" | "profile" | "security">("studio");
  const [draftApp, setDraftApp] = useState<AppearanceSettings>(appearance);
  const [saveMsg, setSaveMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Profile & Lang
  const [fullName, setFullName] = useState(user.name);
  const [userPhone, setUserPhone] = useState(user.phone || "");
  const [prefLang, setPrefLang] = useState<SupportedLang>(lang);

  // Business Info
  const [bizName, setBizName] = useState(business.name);
  const [bizSlug, setBizSlug] = useState(business.slug);
  const [bizCategory, setBizCategory] = useState(business.category);
  const [bizTagline, setBizTagline] = useState(business.tagline);
  const [bizDesc, setBizDesc] = useState(business.description);
  const [bizEmail, setBizEmail] = useState(business.email);
  const [bizPhone, setBizPhone] = useState(business.phone);
  const [bizAddress, setBizAddress] = useState(business.address);
  const [bizCity, setBizCity] = useState(business.city);
  const [bizState, setBizState] = useState(business.state);
  const [bizGstin, setBizGstin] = useState(business.gstin);
  const [bizCurrency, setBizCurrency] = useState(business.currency);
  const [bizLogo, setBizLogo] = useState(business.logoUrl || "");

  // Security & Notifications
  const [notifPrefs, setNotifPrefs] = useState(business.notificationPrefs);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const updateStudio = (patch: Partial<AppearanceSettings>) => {
    const next = { ...draftApp, ...patch };
    setDraftApp(next);
    setAppearancePreview(next);
  };

  const saveAppearance = async (reset = false) => {
    setSaveMsg("");
    setErrorMsg("");
    const payload = reset ? DEFAULT_APPEARANCE : draftApp;
    if (reset) {
      setDraftApp(DEFAULT_APPEARANCE);
      setAppearancePreview(DEFAULT_APPEARANCE);
    }
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "appearance", appearance: payload, reset }),
    });
    if (res.ok) {
      await refreshWorkspace();
      setSaveMsg(reset ? "Appearance reset to NEXBIZ defaults." : "Website Appearance Studio saved.");
    } else {
      setErrorMsg("Failed to save appearance settings.");
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "profile",
        name: fullName,
        phone: userPhone,
        preferredLang: prefLang,
      }),
    });
    if (res.ok) {
      setLang(prefLang);
      await refreshWorkspace();
      setSaveMsg("Profile and language updated.");
    }
  };

  const saveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveMsg("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessName: bizName,
        slug: bizSlug,
        category: bizCategory,
        tagline: bizTagline,
        description: bizDesc,
        email: bizEmail,
        phone: bizPhone,
        address: bizAddress,
        city: bizCity,
        state: bizState,
        gstin: bizGstin,
        currency: bizCurrency,
        logoUrl: bizLogo || null,
      }),
    });
    if (res.ok) {
      await refreshWorkspace();
      setSaveMsg("Business settings saved.");
    }
  };

  const saveNotifications = async () => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "notifications", notificationPrefs: notifPrefs }),
    });
    if (res.ok) setSaveMsg("Notification preferences saved.");
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSaveMsg("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "password", currentPassword: curPw, newPassword: newPw }),
    });
    const d = await res.json();
    if (!res.ok) setErrorMsg(d.error || "Password update failed.");
    else {
      setSaveMsg(d.message);
      setCurPw("");
      setNewPw("");
    }
  };

  const handleLogoUpload = async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const d = await res.json();
    if (res.ok) setBizLogo(d.url);
  };

  const deleteAccount = async () => {
    const res = await fetch("/api/settings", { method: "DELETE" });
    if (res.ok) router.push("/");
  };

  const previewVars = appearanceToCssVars(draftApp) as React.CSSProperties;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">Settings &amp; Website Appearance Studio</h1>
        <p className="text-xs text-slate-400">
          Customize safe design tokens with live preview, manage business details, language, security, and exports.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "studio", label: "Website Appearance Studio" },
          { id: "business", label: "Business Information" },
          { id: "profile", label: "Profile & Language" },
          { id: "security", label: "Security, Alerts & Export" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id as typeof tab);
              setSaveMsg("");
              setErrorMsg("");
            }}
            className={`rounded-xl px-4 py-2 text-xs font-medium cursor-pointer ${
              tab === t.id ? "bg-slate-200 text-slate-950" : "border border-white/10 text-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {saveMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-100">
          <CheckCircle2 className="h-4 w-4" />
          {saveMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-100">
          {errorMsg}
        </div>
      )}

      {tab === "studio" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <GlassCard className="space-y-4 p-5 lg:col-span-7">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Palette className="h-4 w-4" />
              Controlled Design Tokens
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Theme Mode</label>
                <GlassSelect
                  value={draftApp.theme}
                  onChange={(e) => updateStudio({ theme: e.target.value as "dark" | "light" })}
                >
                  <option value="dark">Dark Smoked Glass (Default)</option>
                  <option value="light">Clean Daylight Glass</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Background Atmosphere</label>
                <GlassSelect
                  value={draftApp.bgPalette}
                  onChange={(e) =>
                    updateStudio({ bgPalette: e.target.value as AppearanceSettings["bgPalette"] })
                  }
                >
                  <option value="obsidian">Obsidian Charcoal</option>
                  <option value="midnight">Midnight Blue</option>
                  <option value="graphite">Deep Graphite</option>
                  <option value="slate">Steel Slate</option>
                  <option value="daylight">Neutral Fog</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Accent Highlight</label>
                <GlassSelect
                  value={draftApp.accent}
                  onChange={(e) =>
                    updateStudio({ accent: e.target.value as AppearanceSettings["accent"] })
                  }
                >
                  <option value="silver">Smoky Silver</option>
                  <option value="steel-blue">Steel Blue</option>
                  <option value="ice">Cool Ice</option>
                  <option value="platinum">Platinum White</option>
                  <option value="amber">Warm Gold</option>
                  <option value="emerald">Muted Emerald</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Typography</label>
                <GlassSelect
                  value={draftApp.font}
                  onChange={(e) =>
                    updateStudio({ font: e.target.value as AppearanceSettings["font"] })
                  }
                >
                  <option value="dm-sans">DM Sans</option>
                  <option value="inter">Inter</option>
                  <option value="jakarta">Plus Jakarta Sans</option>
                  <option value="mono-tech">JetBrains Mono Tech</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Sidebar Style</label>
                <GlassSelect
                  value={draftApp.sidebarStyle}
                  onChange={(e) =>
                    updateStudio({
                      sidebarStyle: e.target.value as AppearanceSettings["sidebarStyle"],
                    })
                  }
                >
                  <option value="smoked">Smoked Glass Dock</option>
                  <option value="floating">Floating Rounded Dock</option>
                  <option value="bordered">Crisp Silver Bordered</option>
                  <option value="minimal">Minimal Translucent</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Card Style</label>
                <GlassSelect
                  value={draftApp.cardStyle}
                  onChange={(e) =>
                    updateStudio({ cardStyle: e.target.value as AppearanceSettings["cardStyle"] })
                  }
                >
                  <option value="smoked-glass">Smoked Reflective Glass</option>
                  <option value="deep-matte">Deep Matte Charcoal</option>
                  <option value="reflective">High Specular Glass</option>
                  <option value="clean">Minimal Bordered</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Dashboard Density</label>
                <GlassSelect
                  value={draftApp.density}
                  onChange={(e) =>
                    updateStudio({ density: e.target.value as AppearanceSettings["density"] })
                  }
                >
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Landing Appearance</label>
                <GlassSelect
                  value={draftApp.landingAppearance}
                  onChange={(e) =>
                    updateStudio({
                      landingAppearance: e.target.value as AppearanceSettings["landingAppearance"],
                    })
                  }
                >
                  <option value="aurora">Dark Aurora Atmosphere</option>
                  <option value="cinematic">Cinematic Obsidian</option>
                  <option value="minimal-dark">Minimal Graphite</option>
                </GlassSelect>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 pt-2">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">Glass Opacity</span>
                  <span className="font-mono">{Math.round(draftApp.glassOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.45}
                  max={0.88}
                  step={0.02}
                  value={draftApp.glassOpacity}
                  onChange={(e) => updateStudio({ glassOpacity: Number(e.target.value) })}
                  className="w-full accent-slate-200"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">Blur Intensity</span>
                  <span className="font-mono">{draftApp.blurIntensity}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={28}
                  step={2}
                  value={draftApp.blurIntensity}
                  onChange={(e) => updateStudio({ blurIntensity: Number(e.target.value) })}
                  className="w-full accent-slate-200"
                />
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-slate-400">Border Opacity</span>
                  <span className="font-mono">{Math.round(draftApp.borderOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.06}
                  max={0.24}
                  step={0.02}
                  value={draftApp.borderOpacity}
                  onChange={(e) => updateStudio({ borderOpacity: Number(e.target.value) })}
                  className="w-full accent-slate-200"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 border-t border-white/10 pt-4">
              <GlassButton variant="secondary" size="sm" onClick={() => saveAppearance(true)}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Default
              </GlassButton>
              <GlassButton variant="primary" size="sm" onClick={() => saveAppearance(false)}>
                Save Appearance Changes
              </GlassButton>
            </div>
          </GlassCard>

          {/* Live Preview Pane */}
          <div className="lg:col-span-5">
            <div
              style={previewVars}
              className="rounded-2xl border border-white/15 p-5 transition-all"
            >
              <div
                className="rounded-2xl p-5"
                style={{
                  backgroundColor: "var(--nb-bg)",
                  color: "var(--nb-fg)",
                  fontFamily: "var(--nb-font)",
                }}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-widest">
                    Live Studio Preview
                  </span>
                  <GlassBadge>{draftApp.theme}</GlassBadge>
                </div>
                <div
                  className="rounded-xl p-4"
                  style={{
                    background: "var(--nb-glass-bg)",
                    backdropFilter: "blur(var(--nb-glass-blur))",
                    border: "1px solid var(--nb-glass-border)",
                  }}
                >
                  <div className="text-xs opacity-70">Sample Revenue Card</div>
                  <div className="mt-1 text-2xl font-semibold" style={{ color: "var(--nb-accent)" }}>
                    ₹58,900
                  </div>
                  <div className="mt-2 text-xs opacity-75">
                    Sidebar: {draftApp.sidebarStyle} · Card: {draftApp.cardStyle}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "business" && (
        <GlassCard className="p-6">
          <form onSubmit={saveBusiness} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Business Name</label>
                <GlassInput value={bizName} onChange={(e) => setBizName(e.target.value)} required />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Storefront Slug</label>
                <GlassInput value={bizSlug} onChange={(e) => setBizSlug(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Category</label>
                <GlassInput value={bizCategory} onChange={(e) => setBizCategory(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Currency</label>
                <GlassSelect value={bizCurrency} onChange={(e) => setBizCurrency(e.target.value)}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Business Email</label>
                <GlassInput value={bizEmail} onChange={(e) => setBizEmail(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Business Phone</label>
                <GlassInput value={bizPhone} onChange={(e) => setBizPhone(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">City</label>
                <GlassInput value={bizCity} onChange={(e) => setBizCity(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">State / GSTIN</label>
                <div className="grid grid-cols-2 gap-2">
                  <GlassInput value={bizState} onChange={(e) => setBizState(e.target.value)} placeholder="State" />
                  <GlassInput value={bizGstin} onChange={(e) => setBizGstin(e.target.value)} placeholder="GSTIN" />
                </div>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Address</label>
              <GlassInput value={bizAddress} onChange={(e) => setBizAddress(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Tagline</label>
              <GlassInput value={bizTagline} onChange={(e) => setBizTagline(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Description</label>
              <GlassTextarea rows={2} value={bizDesc} onChange={(e) => setBizDesc(e.target.value)} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-white/20 px-3 py-2 text-xs text-slate-300 cursor-pointer hover:bg-white/5">
                <Upload className="h-3.5 w-3.5" />
                Upload Business Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleLogoUpload(f);
                  }}
                />
              </label>
              <GlassButton type="submit" variant="primary">Save Business Details</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {tab === "profile" && (
        <GlassCard className="p-6 max-w-2xl">
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Full Name</label>
                <GlassInput value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Phone</label>
                <GlassInput value={userPhone} onChange={(e) => setUserPhone(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Interface Language (English, Hindi &amp; Dogri)
              </label>
              <GlassSelect
                value={prefLang}
                onChange={(e) => setPrefLang(e.target.value as SupportedLang)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label} — {l.native} ({l.status})
                  </option>
                ))}
              </GlassSelect>
            </div>
            <GlassButton type="submit" variant="primary">Save Profile &amp; Language</GlassButton>
          </form>
        </GlassCard>
      )}

      {tab === "security" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <GlassCard className="p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-100">Notifications</h2>
            {[
              { key: "lowStock", label: "Low-stock threshold alerts" },
              { key: "pendingPayments", label: "Pending receivables & due reminders" },
              { key: "newOrders", label: "New storefront enquiries & order requests" },
              { key: "festivalReminders", label: "Festival campaign prep reminders" },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(notifPrefs[item.key])}
                  onChange={(e) =>
                    setNotifPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                />
              </label>
            ))}
            <GlassButton size="sm" variant="secondary" onClick={saveNotifications}>
              Save Notification Preferences
            </GlassButton>
          </GlassCard>

          <GlassCard className="p-5 space-y-4">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-100">
              <Shield className="h-4 w-4" />
              Password Management
            </div>
            <form onSubmit={changePassword} className="space-y-3">
              <GlassInput
                type="password"
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                placeholder="Current password"
                disabled={user.isDemo}
              />
              <GlassInput
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="New password (min 8 chars)"
                disabled={user.isDemo}
              />
              <GlassButton type="submit" size="sm" variant="primary" disabled={user.isDemo}>
                Update Password
              </GlassButton>
            </form>

            <div className="border-t border-white/10 pt-4 flex flex-wrap gap-2">
              <a href="/api/settings?export=1">
                <GlassButton type="button" size="sm" variant="secondary">
                  <Download className="h-3.5 w-3.5" />
                  Export Account Data (JSON)
                </GlassButton>
              </a>
              <GlassButton
                type="button"
                size="sm"
                variant="danger"
                onClick={() => setDeleteConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {user.isDemo ? "Close Demo Session" : "Delete Account"}
              </GlassButton>
            </div>
          </GlassCard>
        </div>
      )}

      <GlassModal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title={user.isDemo ? "Close Demo Session?" : "Permanently Delete Account?"}
      >
        <p className="text-xs text-slate-300">
          {user.isDemo
            ? "This signs you out of the isolated Sweet Crumbs Bakery demo workspace."
            : "This permanently deletes your user account, business profile, products, customers, invoices, and Smart Khata history."}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <GlassButton variant="secondary" size="sm" onClick={() => setDeleteConfirmOpen(false)}>
            Cancel
          </GlassButton>
          <GlassButton variant="danger" size="sm" onClick={deleteAccount}>
            Confirm
          </GlassButton>
        </div>
      </GlassModal>
    </div>
  );
}
