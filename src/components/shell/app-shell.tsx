"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  BookOpenCheck,
  Boxes,
  Building2,
  CalendarHeart,
  Croissant,
  Crown,
  FileSpreadsheet,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  LayoutDashboard,
  LineChart,
  LogOut,
  Megaphone,
  Menu,
  MessagesSquare,
  Radar,
  ReceiptText,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Store,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { appearanceToCssVars } from "@/lib/appearance";
import { NEXBIZ_SIDEBAR_ROUTES, UPGRADE_ROUTE } from "@/lib/nexbiz-features";
import { useWorkspace } from "@/components/shell/workspace-context";
import { NexbizLogo } from "@/components/brand/nexbiz-logo";
import { GlassBadge, GlassButton } from "@/components/glass/glass-primitives";
import JarvisPanel from "@/components/jarvis/jarvis-panel";
import { AuroraAtmosphere } from "@/components/ui/aurora-background";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  BookOpenCheck,
  Store,
  Boxes,
  Users,
  Sparkles,
  Megaphone,
  TrendingUp,
  CalendarHeart,
  FlaskConical,
  MessagesSquare,
  LineChart,
  FileSpreadsheet,
  HeartPulse,
  SlidersHorizontal,
  ReceiptText,
  Award,
  Radar,
  Croissant,
  GraduationCap,
  Settings,
  UserCheck,
  Building2,
  Crown,
};

interface NotifItem {
  id: string;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  link: string;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, business, appearance, dict } = useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [jarvisDrawerOpen, setJarvisDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const cssVars = useMemo(
    () => appearanceToCssVars(appearance) as React.CSSProperties,
    [appearance],
  );

  useEffect(() => {
    fetch("/api/reminders")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.notifications) setNotifications(d.notifications);
      })
      .catch(() => null);
  }, [pathname]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markNotificationsRead = async () => {
    await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_notifications_read" }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  const filteredNav = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NEXBIZ_SIDEBAR_ROUTES;
    return NEXBIZ_SIDEBAR_ROUTES.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.keywords.some((k) => k.includes(q)) ||
        (dict[r.labelKey as keyof typeof dict] || "").toLowerCase().includes(q),
    );
  }, [searchQuery, dict]);

  const sidebarVariantClass =
    appearance.sidebarStyle === "floating"
      ? "m-3 rounded-2xl nb-glass-elevated"
      : appearance.sidebarStyle === "minimal"
        ? "border-r border-white/[0.08] bg-[#07090c]/42 backdrop-blur-2xl"
        : appearance.sidebarStyle === "bordered"
          ? "border-r border-slate-300/20 nb-glass"
          : "nb-glass border-r border-white/[0.09]";

  const isLight = appearance.theme === "light";

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
        <Link href="/app" onClick={() => setSidebarOpen(false)}>
          <NexbizLogo size="sm" showTagline />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Business Identity Pill */}
      <div className="mx-3 mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold">{business.name}</span>
          <GlassBadge tone={business.isDemo ? "info" : "neutral"}>
            {business.isDemo ? "DEMO" : business.plan}
          </GlassBadge>
        </div>
        <div className="mt-0.5 truncate text-[11px] text-slate-400">{business.category}</div>
      </div>

      {/* Sidebar Nav Search */}
      <div className="px-3 pt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter 23 modules..."
            className="h-8 w-full rounded-lg border border-white/10 bg-black/30 pl-8 pr-2.5 text-xs placeholder:text-slate-500 focus:border-slate-300/30 focus:outline-none"
          />
        </div>
      </div>

      {/* All 23 Required Navigation Items */}
      <nav aria-label="Workspace modules" className="mt-2 flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-4">
        {filteredNav.map((item) => {
          const Icon = ICON_MAP[item.iconName] || LayoutDashboard;
          const active = pathname === item.href;
          const localizedLabel = dict[item.labelKey as keyof typeof dict] || item.title;
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition",
                active
                  ? "bg-slate-200 text-slate-950 shadow-sm"
                  : isLight
                    ? "text-slate-700 hover:bg-black/5 hover:text-slate-950"
                    : "text-slate-300 hover:bg-white/[0.06] hover:text-white",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{localizedLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Visible Upgrade to Pro Section */}
      <div className="border-t border-white/10 p-3 space-y-2">
        <Link
          href={UPGRADE_ROUTE.href}
          onClick={() => setSidebarOpen(false)}
          className="flex items-center justify-between rounded-xl border border-slate-200/20 bg-gradient-to-br from-slate-700/35 to-slate-900/60 px-3 py-2.5 text-xs transition hover:border-slate-200/35"
        >
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4 text-slate-200" />
            <div>
              <div className="font-semibold text-slate-100">{dict.upgradePro}</div>
              <div className="text-[10px] text-slate-400">
                {business.plan === "PRO" ? "Pro Suite Preview" : "Compare Free vs Pro"}
              </div>
            </div>
          </div>
          <span className="text-slate-300">→</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-white cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          {dict.logout}
        </button>
      </div>
    </div>
  );

  return (
    <div
      style={cssVars}
      className={cn(
        "relative min-h-screen flex transition-colors duration-200",
        isLight ? "bg-[#eef1f5] text-slate-900" : "bg-[#040507] text-[var(--nb-fg)]",
      )}
    >
      {/* Live obsidian black & smoky grey Aurora backdrop across Dashboard, Khata & all workspace modules */}
      {!isLight && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#040507] no-print">
          <AuroraAtmosphere starCount={34} speedMultiplier={0.78} pulseDuration={14} />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className={cn("relative z-20 hidden w-64 shrink-0 lg:block sticky top-0 h-screen", sidebarVariantClass)}>
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className={cn("h-full w-72 max-w-[85vw]", sidebarVariantClass)}
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Glass Header */}
        <header className="sticky top-0 z-30 border-b border-white/[0.09] bg-[#07090c]/45 px-4 py-3 backdrop-blur-2xl sm:px-6 no-print shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-200 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="hidden sm:block">
                <p className="text-xs font-medium text-slate-400">{dict.welcomeBack}</p>
                <p className="text-sm font-semibold text-slate-100">
                  {user.name} · <span className="text-slate-400">{business.name}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {business.isDemo && (
                <Link href="/signup">
                  <GlassButton size="sm" variant="primary" className="hidden md:inline-flex">
                    Start My Own Business
                  </GlassButton>
                </Link>
              )}

              <GlassButton
                size="sm"
                variant="secondary"
                onClick={() => setJarvisDrawerOpen(true)}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ask Jarvis</span>
              </GlassButton>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-100 px-1 text-[10px] font-bold text-slate-950">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="nb-glass-elevated absolute right-0 mt-2 w-80 rounded-2xl p-3 shadow-2xl z-50">
                    <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2 text-xs">
                      <span className="font-semibold text-slate-100">Notifications</span>
                      <button
                        type="button"
                        onClick={markNotificationsRead}
                        className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">All caught up.</p>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            href={n.link || "/app"}
                            onClick={() => setNotifOpen(false)}
                            className={cn(
                              "block rounded-xl border p-2.5 text-xs transition hover:bg-white/5",
                              n.isRead
                                ? "border-white/5 text-slate-400"
                                : "border-white/15 bg-white/[0.04] text-slate-200",
                            )}
                          >
                            <div className="font-medium">{n.title}</div>
                            <div className="mt-0.5 text-[11px] text-slate-400">{n.body}</div>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {business.isDemo && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/20 bg-sky-500/10 px-3 py-1.5 text-[11px] text-sky-100">
              <span>
                Exploring isolated demo business: <strong>{business.name}</strong>. Changes here never affect real user accounts.
              </span>
              <div className="flex items-center gap-3">
                <Link href="/app/example-business" className="underline underline-offset-2">
                  Demo Controls
                </Link>
                <Link href="/signup" className="font-semibold underline underline-offset-2">
                  Start My Own Business →
                </Link>
              </div>
            </div>
          )}
        </header>

        {/* Page Body */}
        <main
          className={cn(
            "flex-1 px-4 sm:px-6",
            appearance.density === "compact" ? "py-4" : "py-6",
          )}
        >
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* Global Slide-over Jarvis AI Drawer */}
      {jarvisDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm no-print"
          onClick={() => setJarvisDrawerOpen(false)}
        >
          <div
            className="nb-glass-elevated h-full w-full max-w-lg border-l border-white/15 bg-[#080a0e]/75 p-4 backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <JarvisPanel
              mode="drawer"
              businessName={business.name}
              onClose={() => setJarvisDrawerOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
