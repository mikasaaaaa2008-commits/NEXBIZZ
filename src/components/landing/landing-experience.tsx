"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Boxes,
  CalendarHeart,
  Check,
  ChefHat,
  FileSpreadsheet,
  FlaskConical,
  HeartPulse,
  LogIn,
  Menu,
  Mic,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import AuroraBackground from "@/components/ui/aurora-background";
import ClosingTiles from "@/components/ui/closing-tiles-sphere";
import { NexbizLogo } from "@/components/brand/nexbiz-logo";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
} from "@/components/glass/glass-primitives";
import JarvisOrb, { JarvisOrbState } from "@/components/jarvis/jarvis-orb";

const PREVIEW_TABS = [
  {
    id: "khata",
    label: "Smart Khata",
    title: "Real-Time Ledger & Pending Balances",
    metricA: { label: "Monthly Income", value: "₹58,900" },
    metricB: { label: "Pending Receivables", value: "₹8,417" },
    metricC: { label: "Net Margin", value: "63.1%" },
    rows: [
      { left: "Riya Sharma · Celebration Cake", mid: "UPI · Settled", right: "+₹3,465" },
      { left: "Neha & Kabir Events · Balance", mid: "Due in 3 days", right: "₹3,617" },
      { left: "CocaoCraft Distributors · Stock", mid: "Payable · Bank", right: "-₹6,400" },
    ],
  },
  {
    id: "store",
    label: "Online Store",
    title: "Shareable Storefront & Auto-Stock Sync",
    metricA: { label: "Live Products", value: "6 SKUs" },
    metricB: { label: "Open Enquiries", value: "3 Active" },
    metricC: { label: "Public Link", value: "/store/sweet-crumbs" },
    rows: [
      { left: "Belgian Dark Chocolate Truffle Cake", mid: "14 cakes in stock", right: "₹1,650" },
      { left: "Artisan Country Sourdough Loaf", mid: "22 loaves in stock", right: "₹380" },
      { left: "Festive Assorted Gift Hamper", mid: "Low stock · 2 left", right: "₹1,450" },
    ],
  },
  {
    id: "inventory",
    label: "Inventory",
    title: "Stock Valuation & Restock Intelligence",
    metricA: { label: "Cost Valuation", value: "₹24,490" },
    metricB: { label: "Retail Value", value: "₹55,890" },
    metricC: { label: "Low-Stock Alerts", value: "2 SKUs" },
    rows: [
      { left: "Cardamom & Pistachio Cookies", mid: "3 boxes left (Min 6)", right: "Restock" },
      { left: "Signature Festive Gift Hamper", mid: "2 hampers left (Min 5)", right: "Restock" },
      { left: "Sugar-Free Almond Berry Tart", mid: "18 tarts healthy", right: "Healthy" },
    ],
  },
  {
    id: "health",
    label: "Health & Reports",
    title: "Transparent 5-Pillar Business Health",
    metricA: { label: "Overall Score", value: "86 / 100" },
    metricB: { label: "Retention", value: "40% Repeat" },
    metricC: { label: "Exports", value: "PDF & Excel" },
    rows: [
      { left: "Financial Health (25% weight)", mid: "63% net margin", right: "91 / 100" },
      { left: "Customer Retention (20% weight)", mid: "Gold & Platinum cohorts", right: "84 / 100" },
      { left: "Inventory Management (15% weight)", mid: "2 items need reorder", right: "72 / 100" },
    ],
  },
] as const;

const FEATURE_CARDS = [
  {
    icon: BookOpenCheck,
    title: "Smart Khata & P&L",
    desc: "Record daily income, expenses, customer receivables, and supplier payables with automated summaries.",
  },
  {
    icon: Store,
    title: "My Online Store",
    desc: "Publish a dark-glass shareable storefront, collect enquiries and order requests, and sync confirmed sales with stock.",
  },
  {
    icon: Boxes,
    title: "Inventory & Valuation",
    desc: "Track stock-in, stock-out, supplier logs, cost vs retail valuation, and intelligent low-stock reorder prompts.",
  },
  {
    icon: Users,
    title: "Customer Insights & Loyalty",
    desc: "Spot frequent vs inactive buyers, calculate AOV, and run consent-respecting reward tiers.",
  },
  {
    icon: ReceiptText,
    title: "Smart GST Invoices",
    desc: "Generate professional invoices, receipts, quotations, and purchase records with one-click print and PDF export.",
  },
  {
    icon: CalendarHeart,
    title: "Festival & Growth Planner",
    desc: "Built-in Diwali, Holi, Eid, Rakhi, Navratri, Christmas, and Wedding playbooks connected to draft campaigns.",
  },
  {
    icon: FlaskConical,
    title: "Product Trial Lab",
    desc: "Test new products in small isolated batches, track enquiries and feedback, and promote winners to your catalog.",
  },
  {
    icon: FileSpreadsheet,
    title: "Reports & Simulator",
    desc: "Export 10 filtered PDF/Excel business reports and model pricing, discount, and ad-spend scenarios.",
  },
];

export default function LandingExperience() {
  const router = useRouter();
  const [showIntro, setShowIntro] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeTab, setActiveTab] = useState<(typeof PREVIEW_TABS)[number]["id"]>("khata");
  const [jarvisPreviewState, setJarvisPreviewState] = useState<JarvisOrbState>("idle");
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = sessionStorage.getItem("nexbiz_intro_seen");
    if (reduced || seen) {
      setShowIntro(false);
      return;
    }
    const timer = window.setTimeout(() => {
      sessionStorage.setItem("nexbiz_intro_seen", "1");
      setShowIntro(false);
    }, 1450);
    return () => window.clearTimeout(timer);
  }, []);

  const launchDemo = async () => {
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST", body: JSON.stringify({}) });
      if (res.ok) {
        router.push("/app");
        return;
      }
      router.push("/demo");
    } catch {
      router.push("/demo");
    } finally {
      setDemoLoading(false);
    }
  };

  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  return (
    <div className="min-h-screen bg-[#07080b] text-slate-100">
      {/* Opening Atmospheric Reveal (Short & Skippable) */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18, ease: "easeOut" } }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#050608]"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(51,71,98,0.22),transparent_62%)]" />
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              className="relative overflow-hidden rounded-2xl px-8 py-5"
            >
              <NexbizLogo size="lg" showTagline />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                style={{ animation: "silverSweep 1.1s ease-in-out forwards" }}
              />
            </motion.div>
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem("nexbiz_intro_seen", "1");
                setShowIntro(false);
              }}
              className="relative z-10 mt-6 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs tracking-wider text-slate-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
            >
              Skip Intro
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Glass Navigation Bar */}
      <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
        <nav
          aria-label="Primary navigation"
          className="nb-glass mx-auto flex max-w-7xl items-center justify-between rounded-2xl px-4 py-2.5 sm:px-6"
        >
          <Link href="/" className="focus-visible:outline-none">
            <NexbizLogo size="sm" />
          </Link>

          <div className="hidden items-center gap-6 text-xs font-medium text-slate-300 lg:flex">
            <a href="#top" className="transition hover:text-white">Home</a>
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#solutions" className="transition hover:text-white">Solutions</a>
            <a href="#about" className="transition hover:text-white">About</a>
            <a href="#pricing" className="transition hover:text-white">Pricing</a>
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              href="/login"
              className="rounded-xl px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
            >
              Login
            </Link>
            <GlassButton size="sm" variant="secondary" onClick={launchDemo} disabled={demoLoading}>
              {demoLoading ? "Opening..." : "Explore Demo"}
            </GlassButton>
            <Link href="/signup">
              <GlassButton size="sm" variant="primary">
                Get Started
              </GlassButton>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenu((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 md:hidden"
          >
            {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </nav>

        {mobileMenu && (
          <div className="nb-glass-elevated mx-auto mt-2 flex max-w-7xl flex-col gap-2 rounded-2xl p-4 text-sm md:hidden">
            <a href="#top" onClick={() => setMobileMenu(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">Home</a>
            <a href="#features" onClick={() => setMobileMenu(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">Features</a>
            <a href="#solutions" onClick={() => setMobileMenu(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">Solutions</a>
            <a href="#about" onClick={() => setMobileMenu(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">About</a>
            <a href="#pricing" onClick={() => setMobileMenu(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">Pricing</a>
            <div className="mt-2 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
              <Link href="/login" className="rounded-xl border border-white/10 py-2 text-center text-xs">Login</Link>
              <button type="button" onClick={launchDemo} className="rounded-xl border border-white/15 bg-white/5 py-2 text-xs">Demo</button>
              <Link href="/signup" className="rounded-xl bg-slate-200 py-2 text-center text-xs font-semibold text-slate-950">Start</Link>
            </div>
          </div>
        )}
      </header>

      <main id="top">
        {/* 1. HERO SECTION — 3D CLOSING TILES SPHERE SHOWCASE */}
        <ClosingTiles
          headingTag="h1"
          badge="NEXBIZ OS · Drag Sphere or Click Any Preview Tile"
          title="One Platform. Every Business. Endless Possibilities."
          subtitle="Manage your business, understand customers, simplify finances, and grow with Jarvis AI — all inside a dark smoked-glass OS."
          ctaLabel="Get Started"
          ctaSub="Everything your business needs, in one place."
          href="/signup"
          height="min(91svh, 820px)"
          rows={10}
          secondaryActions={
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.12] px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/[0.2]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Login to Workspace
              </Link>
              <button
                type="button"
                onClick={launchDemo}
                disabled={demoLoading}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-5 py-2.5 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-white/30 hover:bg-white/[0.1] hover:text-white cursor-pointer"
              >
                <ChefHat className="h-3.5 w-3.5 text-slate-300" />
                {demoLoading ? "Launching Sweet Crumbs..." : "Explore Demo"}
              </button>
              <a
                href="#live-showcase"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-4 py-2.5 text-xs text-slate-300 backdrop-blur-md transition hover:border-white/25 hover:text-white"
              >
                Live Preview
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </>
          }
        />

        {/* 2. DARK AURORA LIVE WORKSPACE SHOWCASE */}
        <AuroraBackground id="live-showcase" className="py-16 px-4 sm:px-6 lg:py-20" starCount={42}>
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6 }}
              className="space-y-6 lg:col-span-6"
            >
              <GlassBadge>
                <Sparkles className="h-3 w-3" />
                Glassmorphism Business Operating System
              </GlassBadge>
              <h2 className="text-3xl font-semibold leading-[1.15] tracking-tight text-slate-50 sm:text-4xl lg:text-[42px]">
                Built for calm clarity across every daily operation.
              </h2>
              <p className="max-w-xl text-base leading-relaxed text-slate-300">
                Manage your business, understand your customers, simplify finances, and discover smarter ways to grow — all from one intelligent platform with strict per-business isolation.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/signup">
                  <GlassButton size="lg" variant="primary">
                    Start Free Workspace
                    <ArrowRight className="h-4 w-4" />
                  </GlassButton>
                </Link>
                <Link href="/login">
                  <GlassButton size="lg" variant="secondary">
                    <LogIn className="h-4 w-4" />
                    Sign In
                  </GlassButton>
                </Link>
                <GlassButton size="lg" variant="ghost" onClick={launchDemo} disabled={demoLoading}>
                  {demoLoading ? "Launching Sweet Crumbs..." : "Explore Demo"}
                </GlassButton>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-300" />
                  Business-isolated workspaces
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ChefHat className="h-3.5 w-3.5 text-slate-300" />
                  Includes Sweet Crumbs Bakery interactive demo
                </span>
              </div>
            </motion.div>

            {/* Live Product Preview */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <GlassCard variant="elevated" className="p-5 sm:p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                    <span className="text-xs font-medium text-slate-300">
                      Sweet Crumbs Bakery · Live Workspace Preview
                    </span>
                  </div>
                  <GlassBadge tone="info">Demo Snapshot</GlassBadge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="nb-glass-subtle rounded-xl p-3">
                    <div className="text-[11px] text-slate-400">Revenue</div>
                    <div className="mt-1 text-lg font-semibold text-slate-50">₹2,39,260</div>
                  </div>
                  <div className="nb-glass-subtle rounded-xl p-3">
                    <div className="text-[11px] text-slate-400">Net Profit</div>
                    <div className="mt-1 text-lg font-semibold text-emerald-200">₹1,51,060</div>
                  </div>
                  <div className="nb-glass-subtle col-span-2 rounded-xl p-3 sm:col-span-1">
                    <div className="text-[11px] text-slate-400">Pending Receivables</div>
                    <div className="mt-1 text-lg font-semibold text-amber-200">₹8,417</div>
                  </div>
                </div>

                {/* Minimalist Smoked-Glass Trajectory Bars */}
                <div className="mt-4 rounded-xl border border-white/10 bg-black/35 p-4">
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                    <span>6-Month Revenue vs Expenses</span>
                    <span className="font-mono text-slate-300">63.1% margin</span>
                  </div>
                  <div className="grid h-28 grid-cols-6 items-end gap-2.5 pt-2">
                    {[
                      { m: "Jul", rev: 48, exp: 20 },
                      { m: "Aug", rev: 58, exp: 25 },
                      { m: "Sep", rev: 70, exp: 28 },
                      { m: "Oct", rev: 96, exp: 38 },
                      { m: "Nov", rev: 86, exp: 32 },
                      { m: "Dec", rev: 62, exp: 18 },
                    ].map((bar) => (
                      <div key={bar.m} className="flex h-full flex-col items-center justify-end gap-1">
                        <div className="flex w-full items-end justify-center gap-1" style={{ height: "84%" }}>
                          <div
                            className="w-2.5 rounded-t bg-gradient-to-t from-slate-400 to-slate-100"
                            style={{ height: `${bar.rev}%` }}
                          />
                          <div
                            className="w-2.5 rounded-t bg-slate-700"
                            style={{ height: `${bar.exp}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-500">{bar.m}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>23 integrated modules · Online Store · Jarvis AI</span>
                  <Link href="/store/sweet-crumbs-bakery" className="text-slate-200 underline-offset-4 hover:underline">
                    View Public Demo Storefront →
                  </Link>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        </AuroraBackground>

        {/* 2. PLATFORM INTRODUCTION */}
        <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <GlassCard className="p-7 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-3 lg:col-span-5">
                <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
                  Built for Real Operators
                </span>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
                  From kitchen tables to retail storefronts — one calm operating system.
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-slate-300 lg:col-span-7 sm:text-base">
                Local shops, home-based founders, independent sellers, and service entrepreneurs often juggle scattered notebooks, spreadsheets, billing apps, and chat orders. NEXBIZ unifies ledgers, stock, digital storefronts, customer retention, festival campaign planning, financial reports, and conversational AI inside a cohesive dark glass workspace built for clarity rather than clutter.
              </p>
            </div>
          </GlassCard>
        </section>

        {/* 3. KEY FEATURES SHOWCASE */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-50">
              23 connected modules designed to work together
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURE_CARDS.map((f) => {
              const Icon = f.icon;
              return (
                <GlassCard key={f.title} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-slate-200">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-100">{f.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">{f.desc}</p>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </section>

        {/* 4. INTERACTIVE PRODUCT PREVIEW */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
                Interactive Preview
              </span>
              <h2 className="mt-2 text-2xl font-semibold text-slate-50 sm:text-3xl">
                Inspect how daily workflows connect
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {PREVIEW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-slate-200 text-slate-950"
                      : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <GlassCard variant="elevated" className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <h3 className="text-lg font-semibold text-slate-100">{currentTab.title}</h3>
              <Link href="/demo" className="text-xs text-slate-300 hover:text-white">
                Try live in Sweet Crumbs Bakery →
              </Link>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {[currentTab.metricA, currentTab.metricB, currentTab.metricC].map((m) => (
                <div key={m.label} className="nb-glass-subtle rounded-xl p-4">
                  <div className="text-xs text-slate-400">{m.label}</div>
                  <div className="mt-1 text-xl font-semibold text-slate-100">{m.value}</div>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-2.5">
              {currentTab.rows.map((row) => (
                <div
                  key={row.left}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm"
                >
                  <span className="font-medium text-slate-200">{row.left}</span>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="text-slate-400">{row.mid}</span>
                    <span className="font-mono font-semibold text-slate-100">{row.right}</span>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </section>

        {/* 5. BUSINESS SOLUTIONS */}
        <section id="solutions" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
              Every Category Supported
            </span>
            <h2 className="mt-2 text-2xl font-semibold text-slate-50 sm:text-3xl">
              Tailored workflows across industries & founders
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Home-Based Bakeries & Kitchens",
                desc: "Track custom cake orders, ingredient suppliers, trial desserts, and festival hampers.",
              },
              {
                title: "Neighborhood Retail & Kirana",
                desc: "Maintain customer credit khatas, barcode SKUs, stock valuations, and GST invoices.",
              },
              {
                title: "Boutiques, Crafts & Sellers",
                desc: "Share your storefront link on Instagram or WhatsApp and monitor repeat buyer cohorts.",
              },
              {
                title: "Studios, Salons & Services",
                desc: "Issue quotations, manage retainers, build loyalty rewards, and simulate pricing changes.",
              },
            ].map((sol) => (
              <GlassCard key={sol.title} variant="subtle" className="p-5">
                <h3 className="text-base font-semibold text-slate-100">{sol.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{sol.desc}</p>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* 6. JARVIS AI INTRODUCTION (with Aurora + Particle Orb) */}
        <AuroraBackground className="my-6 py-16 px-4 sm:px-6" starCount={36}>
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-12">
            <div className="flex flex-col items-center lg:col-span-5">
              <GlassCard variant="elevated" className="flex flex-col items-center p-6">
                <JarvisOrb state={jarvisPreviewState} size={230} particleCount={1400} />
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {(["idle", "listening", "processing", "speaking", "inactive"] as JarvisOrbState[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setJarvisPreviewState(st)}
                        className={`rounded-full px-2.5 py-1 text-[11px] capitalize transition cursor-pointer ${
                          jarvisPreviewState === st
                            ? "bg-slate-200 text-slate-950 font-semibold"
                            : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {st}
                      </button>
                    ),
                  )}
                </div>
              </GlassCard>
            </div>

            <div className="space-y-5 lg:col-span-7">
              <GlassBadge>
                <Mic className="h-3 w-3" />
                Voice & Intelligence Core
              </GlassBadge>
              <h2 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
                Meet Jarvis — your particle-powered AI business & knowledge assistant
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Jarvis combines a silver particle visualization with voice input, spoken replies, live business data awareness, website navigation commands, and general-purpose AI reasoning powered through a secure server-side integration.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  '"Summarize revenue & pending payments"',
                  '"Open Smart Khata" / "Show Inventory"',
                  '"Explain NEXBIZ"',
                  'General planning, writing & pricing advice',
                ].map((ex) => (
                  <div key={ex} className="nb-glass-subtle rounded-xl px-4 py-3 text-xs text-slate-200">
                    {ex}
                  </div>
                ))}
              </div>
              <div className="pt-1">
                <Link href="/demo">
                  <GlassButton variant="primary">Experience Jarvis in Live Demo</GlassButton>
                </Link>
              </div>
            </div>
          </div>
        </AuroraBackground>

        {/* 7. HOW NEXBIZ WORKS */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8 text-center">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
              Simple Onboarding
            </span>
            <h2 className="mt-2 text-2xl font-semibold text-slate-50 sm:text-3xl">
              How NEXBIZ works
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: Store,
                title: "Create your isolated business workspace",
                desc: "Sign up with your business name and currency, or jump into Sweet Crumbs Bakery in one click without modifying anyone else's data.",
              },
              {
                step: "02",
                icon: BarChart3,
                title: "Track finances, stock & storefront requests",
                desc: "Log daily khata entries, manage products & suppliers, generate PDF invoices, and auto-deduct stock on confirmed orders.",
              },
              {
                step: "03",
                icon: TrendingUp,
                title: "Analyze health, simulate & grow",
                desc: "Inspect your Business Health Score, plan festival offers, test products in Trial Lab, and consult Jarvis anytime.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <GlassCard key={item.step} className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-slate-500">STEP {item.step}</span>
                    <Icon className="h-4 w-4 text-slate-300" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-100">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                </GlassCard>
              );
            })}
          </div>
        </section>

        {/* 8. FREE VS PRO PLANS */}
        <section id="pricing" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
              Transparent Plans
            </span>
            <h2 className="mt-2 text-2xl font-semibold text-slate-50 sm:text-3xl">
              Start Free. Scale to Pro when you are ready.
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              Note: Online card/subscription billing requires connecting a live payment gateway (e.g. Stripe/Razorpay). Demo workspaces explore Pro features transparently with zero simulated payment claims.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <GlassCard className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-slate-100">Free Foundation</h3>
                  <span className="font-mono text-2xl font-semibold text-slate-100">₹0</span>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Essential tools for solo founders and local shops getting organized.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                  {[
                    "Executive Business Dashboard",
                    "Smart Khata (Income, Expenses, Receivables, Payables)",
                    "My Online Storefront & Enquiry Flow",
                    "Inventory & Stock Alerts",
                    "Basic Customer Insights & Invoices",
                    "Standard Reports & Limited Jarvis Usage",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-slate-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6">
                <Link href="/signup" className="block">
                  <GlassButton variant="secondary" className="w-full">
                    Start Free Workspace
                  </GlassButton>
                </Link>
              </div>
            </GlassCard>

            <GlassCard variant="elevated" className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-semibold text-slate-50">NEXBIZ Pro</h3>
                    <span className="text-[11px] uppercase tracking-widest text-slate-400">
                      Full Intelligent Suite
                    </span>
                  </div>
                  <span className="font-mono text-2xl font-semibold text-slate-50">
                    ₹799<span className="text-xs font-normal text-slate-400">/mo</span>
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-300">
                  For growing businesses ready for AI forecasting, market benchmarks, and automation.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-200">
                  {[
                    "Everything in Free + Extended Jarvis AI & Voice",
                    "Competitor Market Insights & Positioning",
                    "Ads & Promotions + Festival Planner",
                    "Customer Loyalty System & Tier Rewards",
                    "Product Trial Lab & What-If Business Simulator",
                    "Business Learning Academy + Full PDF/Excel Exports",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-slate-100" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/signup" className="flex-1">
                  <GlassButton variant="primary" className="w-full">
                    Get Started with NEXBIZ
                  </GlassButton>
                </Link>
                <GlassButton variant="secondary" onClick={launchDemo}>
                  Preview in Demo
                </GlassButton>
              </div>
            </GlassCard>
          </div>
        </section>

        {/* 9. CLOSING VISION & CTA WITH DARK AURORA */}
        <AuroraBackground className="py-18 px-4 sm:px-6" starCount={32}>
          <div className="mx-auto max-w-4xl text-center">
            <HeartPulse className="mx-auto mb-4 h-7 w-7 text-slate-300" />
            <h2 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
              Your Business. Your Vision. One Intelligent Platform.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
              Start your own clean business workspace in seconds, sign in to continue operating, or explore Sweet Crumbs Bakery first with zero risk.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/signup">
                <GlassButton size="lg" variant="primary">
                  Explore NEXBIZ · Start Free
                  <ArrowRight className="h-4 w-4" />
                </GlassButton>
              </Link>
              <Link href="/login">
                <GlassButton size="lg" variant="secondary">
                  <LogIn className="h-4 w-4" />
                  Login
                </GlassButton>
              </Link>
              <Link href="/demo">
                <GlassButton size="lg" variant="ghost">
                  Explore Demo Business
                </GlassButton>
              </Link>
            </div>
          </div>
        </AuroraBackground>
      </main>

      {/* 11. FOOTER */}
      <footer className="border-t border-white/10 bg-[#050608] px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row">
          <div className="max-w-sm space-y-2.5">
            <NexbizLogo size="sm" showTagline />
            <p className="text-xs leading-relaxed text-slate-400">
              One Platform. Every Business. Endless Possibilities. Built with dark smoked glassmorphism, real database isolation, and server-side Jarvis AI integration.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 text-xs sm:grid-cols-3">
            <div className="space-y-2">
              <div className="font-semibold text-slate-200">Platform</div>
              <div className="flex flex-col gap-1.5 text-slate-400">
                <a href="#features" className="hover:text-white">Features</a>
                <a href="#solutions" className="hover:text-white">Solutions</a>
                <a href="#pricing" className="hover:text-white">Pricing</a>
              </div>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-slate-200">Explore</div>
              <div className="flex flex-col gap-1.5 text-slate-400">
                <Link href="/demo" className="hover:text-white">Sweet Crumbs Demo</Link>
                <Link href="/store/sweet-crumbs-bakery" className="hover:text-white">Public Demo Storefront</Link>
                <Link href="/signup" className="hover:text-white">Create Business</Link>
              </div>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-slate-200">Account</div>
              <div className="flex flex-col gap-1.5 text-slate-400">
                <Link href="/login" className="hover:text-white">Sign In</Link>
                <Link href="/forgot-password" className="hover:text-white">Forgot Password</Link>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-6 text-[11px] text-slate-500">
          <span>© {new Date().getFullYear()} NEXBIZ Business Operating System.</span>
          <span>Demo data is strictly isolated from user workspaces. External AI/OAuth require configured keys.</span>
        </div>
      </footer>
    </div>
  );
}
