export interface NexbizRouteItem {
  id: string;
  labelKey: string;
  title: string;
  href: string;
  group: "Core" | "Growth" | "Intelligence" | "Community" | "Account";
  iconName: string;
  description: string;
  keywords: string[];
}

// Authoritative NEXBIZ feature map (also consumed by Jarvis Website Explanation & Voice Navigation)
export const NEXBIZ_SIDEBAR_ROUTES: NexbizRouteItem[] = [
  {
    id: "dashboard",
    labelKey: "dashboard",
    title: "Dashboard",
    href: "/app",
    group: "Core",
    iconName: "LayoutDashboard",
    description: "Executive overview with live revenue, expenses, net profit, pending payments, product alerts, and multi-chart analytics.",
    keywords: ["dashboard", "home", "overview", "summary", "metrics", "kpi"],
  },
  {
    id: "khata",
    labelKey: "smartKhata",
    title: "Smart Khata",
    href: "/app/khata",
    group: "Core",
    iconName: "BookOpenCheck",
    description: "Digital ledger for recording income, expenses, customer receivables, supplier payables, and daily/monthly P&L.",
    keywords: ["khata", "ledger", "income", "expense", "receivable", "payable", "pending payment"],
  },
  {
    id: "store",
    labelKey: "onlineStore",
    title: "My Online Store",
    href: "/app/store",
    group: "Core",
    iconName: "Store",
    description: "Manage catalog, product photos, pricing, discounts, customer enquiries, order requests, and public storefront link.",
    keywords: ["store", "shop", "online store", "products", "catalog", "storefront", "orders"],
  },
  {
    id: "inventory",
    labelKey: "inventory",
    title: "Inventory & Stock",
    href: "/app/inventory",
    group: "Core",
    iconName: "Boxes",
    description: "Track stock-in, stock-out, suppliers, valuation, low-stock alerts, movement history, and automatic deduction on sales.",
    keywords: ["inventory", "stock", "warehouse", "supplier", "restock", "low stock"],
  },
  {
    id: "customers",
    labelKey: "customers",
    title: "Customer Insights",
    href: "/app/customers",
    group: "Core",
    iconName: "Users",
    description: "Analyze new, returning, and frequent customers, average order value, purchase frequency, and retention trends.",
    keywords: ["customer", "customers", "insights", "retention", "buyers", "aov"],
  },
  {
    id: "jarvis",
    labelKey: "jarvis",
    title: "AI Business Assistant",
    href: "/app/jarvis",
    group: "Intelligence",
    iconName: "Sparkles",
    description: "Interactive Jarvis AI assistant with animated silver particle orb, voice & text interaction, navigation, and business analysis.",
    keywords: ["jarvis", "ai", "assistant", "voice", "orb", "chat"],
  },
  {
    id: "promotions",
    labelKey: "promotions",
    title: "Ads & Promotions",
    href: "/app/promotions",
    group: "Growth",
    iconName: "Megaphone",
    description: "Create marketing campaigns, social captions, ad copy, banner previews, audience plans, and campaign calendar drafts.",
    keywords: ["ads", "promotions", "marketing", "campaign", "captions", "banners"],
  },
  {
    id: "grow",
    labelKey: "growBusiness",
    title: "Grow My Business",
    href: "/app/grow",
    group: "Growth",
    iconName: "TrendingUp",
    description: "Actionable growth recommendations derived from sales velocity, expenses, inventory, pricing, and seasonal demand.",
    keywords: ["grow", "growth", "recommendations", "ideas", "scale"],
  },
  {
    id: "festivals",
    labelKey: "festivals",
    title: "Festival Planner",
    href: "/app/festivals",
    group: "Growth",
    iconName: "CalendarHeart",
    description: "Seasonal & festival campaign planner for Diwali, Holi, Raksha Bandhan, Eid, Christmas, Navratri, Independence Day & Weddings.",
    keywords: ["festival", "diwali", "holi", "eid", "rakhi", "navratri", "wedding", "planner"],
  },
  {
    id: "trial-lab",
    labelKey: "trialLab",
    title: "Product Trial Lab",
    href: "/app/trial-lab",
    group: "Growth",
    iconName: "FlaskConical",
    description: "Test new products safely with isolated trial quantities, trial pricing, enquiries, feedback, and launch readiness analysis.",
    keywords: ["trial", "lab", "test product", "experiment", "launch"],
  },
  {
    id: "community",
    labelKey: "community",
    title: "Community",
    href: "/app/community",
    group: "Community",
    iconName: "MessagesSquare",
    description: "Connect with business owners, showcase products, share success stories, comment, and use built-in moderation tools.",
    keywords: ["community", "forum", "posts", "networking", "stories"],
  },
  {
    id: "analytics",
    labelKey: "analytics",
    title: "Report Analysis",
    href: "/app/analytics",
    group: "Intelligence",
    iconName: "LineChart",
    description: "Deep-dive financial, margin, customer cohort, and product matrix analysis across custom timeframes.",
    keywords: ["analysis", "analytics", "charts", "performance", "margins"],
  },
  {
    id: "reports",
    labelKey: "reports",
    title: "Exportable Business Reports",
    href: "/app/reports",
    group: "Intelligence",
    iconName: "FileSpreadsheet",
    description: "Generate filtered Sales, Revenue, Expense, P&L, Inventory, Customer, Payment, and Health reports with PDF and Excel exports.",
    keywords: ["reports", "export", "pdf", "excel", "download", "csv"],
  },
  {
    id: "health",
    labelKey: "healthScore",
    title: "Business Health Score",
    href: "/app/health",
    group: "Intelligence",
    iconName: "HeartPulse",
    description: "Transparent 5-pillar evaluation of financial, sales, retention, inventory, and growth health with honest data sufficiency checks.",
    keywords: ["health", "score", "diagnosis", "financial health"],
  },
  {
    id: "simulator",
    labelKey: "simulator",
    title: "What-If Business Simulator",
    href: "/app/simulator",
    group: "Intelligence",
    iconName: "SlidersHorizontal",
    description: "Simulate price adjustments, discounts, ad spend, stock expansion, and new launches with clearly labeled projections.",
    keywords: ["simulator", "what if", "forecast", "pricing", "scenario"],
  },
  {
    id: "invoices",
    labelKey: "invoices",
    title: "Smart Invoice Generator",
    href: "/app/invoices",
    group: "Core",
    iconName: "ReceiptText",
    description: "Create GST-ready invoices, receipts, quotations, and purchase records with print and downloadable PDF output.",
    keywords: ["invoice", "bill", "receipt", "quotation", "pdf"],
  },
  {
    id: "loyalty",
    labelKey: "loyalty",
    title: "Customer Loyalty System",
    href: "/app/loyalty",
    group: "Growth",
    iconName: "Award",
    description: "Manage customer points, tiers, rewards, inactive buyer win-backs, and consent-based reward reminders.",
    keywords: ["loyalty", "points", "rewards", "tiers", "repeat"],
  },
  {
    id: "competitors",
    labelKey: "competitors",
    title: "Competitor Market Insights",
    href: "/app/competitors",
    group: "Intelligence",
    iconName: "Radar",
    description: "Log and compare publicly available competitor pricing, categories, promotions, and market positioning with timestamps.",
    keywords: ["competitor", "market", "benchmark", "comparison"],
  },
  {
    id: "example-business",
    labelKey: "exampleBusiness",
    title: "Explore Example Business",
    href: "/app/example-business",
    group: "Community",
    iconName: "Croissant",
    description: "Explore Sweet Crumbs Bakery, an isolated home-based bakery demonstration with realistic operations, or start your own business.",
    keywords: ["demo", "example", "sweet crumbs", "bakery", "sample"],
  },
  {
    id: "academy",
    labelKey: "academy",
    title: "Business Learning Academy",
    href: "/app/academy",
    group: "Community",
    iconName: "GraduationCap",
    description: "Beginner-friendly interactive lessons across 10 core business skills with quizzes and completion tracking.",
    keywords: ["academy", "learn", "lessons", "course", "education"],
  },
  {
    id: "settings",
    labelKey: "settings",
    title: "Settings",
    href: "/app/settings",
    group: "Account",
    iconName: "Settings",
    description: "Includes Website Appearance Studio (live preview), language (English, Hindi, Dogri), currency, security, and data export/deletion.",
    keywords: ["settings", "appearance", "theme", "studio", "language", "security", "password"],
  },
  {
    id: "owner",
    labelKey: "businessOwner",
    title: "Business Owner",
    href: "/app/owner",
    group: "Account",
    iconName: "UserCheck",
    description: "Owner identity, personal milestones, saved reminders, role overview, and security checklist.",
    keywords: ["owner", "profile", "personal"],
  },
  {
    id: "account",
    labelKey: "businessAccount",
    title: "My Business Account",
    href: "/app/account",
    group: "Account",
    iconName: "Building2",
    description: "Business entity details, public storefront share links, plan details, integration status, and account portability.",
    keywords: ["account", "business account", "plan", "billing", "storefront link"],
  },
];

export const UPGRADE_ROUTE: NexbizRouteItem = {
  id: "upgrade",
  labelKey: "upgradePro",
  title: "Upgrade to Pro",
  href: "/app/upgrade",
  group: "Account",
  iconName: "Crown",
  description: "Compare Free vs Pro capabilities and review billing/payment provider readiness.",
  keywords: ["upgrade", "pro", "pricing", "plan", "subscription"],
};

export function findRouteForCommand(query: string): NexbizRouteItem | null {
  const q = query.toLowerCase().trim();
  const all = [...NEXBIZ_SIDEBAR_ROUTES, UPGRADE_ROUTE];
  for (const r of all) {
    if (q.includes(r.title.toLowerCase()) || r.keywords.some((kw) => q.includes(kw))) {
      return r;
    }
  }
  return null;
}

export function getWebsiteExplanationSummary(): string {
  return [
    "NEXBIZ is an intelligent glassmorphism business operating system built for local shops, home-based founders, solo sellers, and growing SMBs.",
    "Core modules include: Executive Dashboard (KPIs & multi-chart analytics), Smart Khata (income, expenses, receivables, payables), My Online Store (catalog + public shareable storefront with enquiry/order requests), Inventory & Stock (stock movements, valuation, automatic sales deduction), Customer Insights, and Smart Invoice Generator (with PDF/print).",
    "Growth & intelligence tools include: Jarvis AI Assistant (animated silver particle orb with voice/text & live metrics), Ads & Promotions, Grow My Business recommendations, Festival Planner (Diwali, Holi, Eid, Rakhi, Christmas, Navratri, Independence Day, Weddings), Product Trial Lab, Business Health Score, What-If Simulator, Competitor Market Insights, Customer Loyalty System, Exportable Reports (PDF/Excel), Business Community, and Business Learning Academy.",
    "You can also customize the UI live inside Settings -> Website Appearance Studio, explore the isolated Sweet Crumbs Bakery demo business, or switch between English, Hindi, and Dogri.",
  ].join("\n\n");
}
