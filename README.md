# NEXBIZ — Glassmorphism Business Operating System with Jarvis AI

**Tagline:** *One Platform. Every Business. Endless Possibilities.*

NEXBIZ is a full-stack, database-backed business management platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, and **Prisma**. It combines a dark smoked-glass aesthetic, cursor-reactive surface reflections, a customized dark `AuroraBackground`, an adapted 3D `ClosingTiles` sphere showcase, 23 integrated business modules, an isolated interactive **Sweet Crumbs Bakery** demonstration business, and **Jarvis** — an animated silver-particle AI assistant.

---

## Core Architecture & Modules

### Public Surfaces (Indexable without Login)
- `/` — Cinematic opening reveal (skippable) + 11-section dark glass landing page featuring `AuroraBackground`, interactive product preview tabs, Jarvis orb preview, Free vs Pro comparison, and `ClosingTiles` 3D sphere.
- `/login`, `/signup`, `/forgot-password` — Smoked-glass authentication with `scrypt` password hashing, HTTP-only signed session cookies, and transparent Google/Apple OAuth readiness checks.
- `/demo` — Isolated gateway to **Sweet Crumbs Bakery** (`POST /api/auth/demo` provisions a per-visitor sandbox workspace so edits never affect real users).
- `/store/[slug]` — Public shareable storefront (e.g. `/store/sweet-crumbs-bakery`) supporting catalog filtering and direct customer enquiry/order requests (without fabricating online payment confirmation).
- `/sitemap.xml` & `/robots.txt` — Search-engine indexing metadata (`src/app/sitemap.ts`, `src/app/robots.ts`).

### Protected Workspace (`/app/**` — 23 Modules + Upgrade)
1. **Dashboard** (`/app`) — 10 KPIs, 7 interactive SVG charts, and 5 date filters (`Today`, `This Week`, `This Month`, `This Year`, `Custom Range`).
2. **Smart Khata** (`/app/khata`) — Income, expenses, customer receivables, supplier payables, search/filters, P&L overview, and one-click settlement.
3. **My Online Store** (`/app/store`) — Product CRUD, validated local image upload (`/api/upload`), storefront availability toggles, and order confirmation with automatic stock deduction.
4. **Inventory & Stock** (`/app/inventory`) — Stock-in/out/adjustment, suppliers, cost & retail valuation, low-stock alerts, restock suggestions, and movement history.
5. **Customer Insights** (`/app/customers`) — New, Returning, Frequent, and Inactive buyer segmentation, AOV, popular vs slow-moving products.
6. **AI Business Assistant** (`/app/jarvis` + global slide-over drawer) — 1,600+ particle silver orb (`idle`, `listening`, `processing`, `speaking`, `inactive`), voice recognition + Web Audio mic visualizer + TTS output + `"Hey Jarvis"` wake-word support where browser-supported + website navigation + `"Explain NEXBIZ"` mode.
7. **Ads & Promotions** (`/app/promotions`) — Campaign copy, banner previews, audience planning, budgets, and drafts.
8. **Grow My Business** (`/app/grow`) — Live recommendations computed from actual sales, expenses, inventory, and pricing metrics.
9. **Festival Planner** (`/app/festivals`) — Diwali, Holi, Raksha Bandhan, Eid, Christmas, Navratri, Independence Day & Wedding Season playbooks connected to draft campaigns & reminders.
10. **Product Trial Lab** (`/app/trial-lab`) — Pre-launch test batches isolated from confirmed sales, tracking enquiries, trial orders, feedback, and graduation to main catalog.
11. **Community** (`/app/community`) — Business showcases, discussions, success stories, comments, likes, and moderation reporting.
12. **Report Analysis** (`/app/analytics`) — Deep operating margins, expense ratios, and category breakdown.
13. **Exportable Business Reports** (`/app/reports`) — 10 filtered report views with real **PDF (`jspdf`)** and **Excel (`.xlsx`)** exports.
14. **Business Health Score** (`/app/health`) — Weighted 5-pillar diagnostic with transparent formula and honest insufficient-data guard.
15. **What-If Business Simulator** (`/app/simulator`) — Interactive price, discount, ad spend, inventory, and new-launch estimators (explicitly labeled as estimates).
16. **Smart Invoice Generator** (`/app/invoices`) — Invoices, Receipts, Quotations, and Purchase records with Print and PDF export.
17. **Customer Loyalty System** (`/app/loyalty`) — Points, tiers, reward redemption, and consent-gated reminders.
18. **Competitor Market Insights** (`/app/competitors`) — Timestamped public competitor price/promo observation tracker.
19. **Explore Example Business** (`/app/example-business`) — Launch or reset isolated Sweet Crumbs Bakery demo.
20. **Business Learning Academy** (`/app/academy`) — 10 beginner-friendly interactive business lessons with quizzes & persistent progress.
21. **Settings & Website Appearance Studio** (`/app/settings`) — Live safe design-token editor (`theme`, `bgPalette`, `accent`, `font`, `sidebarStyle`, `cardStyle`, `glassOpacity`, `blurIntensity`, `borderOpacity`, `density`, `landingAppearance`), English/Hindi/Dogri language switcher, business info, security, JSON export, and account deletion.
22. **Business Owner** (`/app/owner`) — Owner identity, security isolation status, and personal action reminders.
23. **My Business Account** (`/app/account`) — Business entity summary, shareable storefront URL, and external integration status.
24. **Upgrade to Pro** (`/app/upgrade`) — Free vs Pro comparison table and payment gateway readiness notice.

---

## Local Development Setup

### 1. Prerequisites
- **Node.js 20+ (or 22/24 LTS)** and **pnpm** (or npm)
- **Git** (optional for pushing to GitHub)

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Minimum local `.env`:
```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="your-long-random-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Install, Generate Prisma Client, Push Schema & Seed Demo Data
```bash
pnpm install
pnpm exec prisma generate
pnpm exec prisma db push
pnpm run db:seed
```

### 4. Start Development or Production Server
```bash
pnpm run dev
# Or production build:
pnpm run build
pnpm run start
```
Visit `http://localhost:3000`.

---

## AI & OAuth Configuration (Optional External Keys)

- **Jarvis AI Provider (Server-side only — never exposed to browser):**
  - Set `AI_PROVIDER="gemini"` and `GEMINI_API_KEY="..."` (from Google AI Studio), **OR**
  - Set `AI_PROVIDER="openai"` and `OPENAI_API_KEY="..."` (supports OpenAI or OpenAI-compatible `OPENAI_BASE_URL`).
  - Without an API key, Jarvis transparently states no generative key is configured while keeping live database summaries, `"Explain NEXBIZ"`, and website navigation working.
- **Google & Apple Sign-In:**
  - Set `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`, or `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`.
  - When unconfigured, login/signup pages clearly inform visitors instead of faking OAuth.

---

## Deployment Guide (GitHub + Vercel + PostgreSQL)

1. **Switch Prisma to PostgreSQL** (SQLite files do not persist across serverless Vercel invocations):
   - Provision a managed PostgreSQL database (e.g., **Supabase**, **Neon**, or **Vercel Postgres**).
   - Update `provider = "postgresql"` inside `prisma/schema.prisma`.
   - Set `DATABASE_URL="postgresql://..."` in Vercel Project Environment Variables.
2. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial NEXBIZ platform"
   git branch -M main
   git remote add origin https://github.com/<your-user>/nexbiz.git
   git push -u origin main
   ```
3. **Deploy on Vercel**:
   - Import the GitHub repo at [vercel.com/new](https://vercel.com/new).
   - Add environment variables (`DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, optional `GEMINI_API_KEY` / `OPENAI_API_KEY`, OAuth credentials).
   - Build command: `npx prisma db push && npm run build` (or run `prisma db push` in CI/locally against production DB before deploy).
4. **Custom Domain & Google Search Console Indexing**:
   - In Vercel **Settings -> Domains**, add your custom domain (e.g., `nexbiz.yourdomain.com`) and configure the DNS `A` / `CNAME` records shown by Vercel.
   - Open [Google Search Console](https://search.google.com/search-console), add your domain property, verify DNS ownership via the TXT record, submit `https://yourdomain.com/sitemap.xml`, and request indexing for `/`.
   - Note: Deploying a website does not automatically place it in Google search results — verification and sitemap submission in Search Console initiates crawling and indexing.

---

## Attribution & Licenses
- `ClosingTiles` (`src/components/ui/closing-tiles-sphere.tsx`) preserves the original MIT license notice and attribution: `© 2026 Andrii Boichuk · https://aboichuk.com · Code: MIT License · ref ab-fbf82ebd`, adapted for NEXBIZ.
- `AuroraBackground` (`src/components/ui/aurora-background.tsx`) adapted for NEXBIZ dark graphite/steel-blue/smoky-silver palette..
