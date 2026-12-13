import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { AppearanceSettings, DEFAULT_APPEARANCE, sanitizeAppearance } from "@/lib/appearance";
import { safeJsonParse } from "@/lib/utils";

const SESSION_COOKIE = "nexbiz_session";
const DEMO_CLONE_COOKIE = "nexbiz_demo_biz";

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || "nexbiz-dev-fallback-secret-do-not-use-in-prod";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function hashToken(token: string): string {
  return crypto.createHmac("sha256", getAuthSecret()).update(token).digest("hex");
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export async function createSession(userId: string, businessId: string, rememberMe = false) {
  const rawToken = generateSessionToken();
  const tokenHash = hashToken(rawToken);
  const maxAgeDays = rememberMe ? 30 : 2;
  const expiresAt = new Date(Date.now() + maxAgeDays * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      businessId,
      rememberMe,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return { expiresAt };
}

export async function destroySession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } }).catch(() => null);
  }
  cookieStore.delete(SESSION_COOKIE);
}

export interface AuthContext {
  sessionId: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    phone: string | null;
    preferredLang: string;
    authProvider: string;
    isDemo: boolean;
    createdAt: Date;
  };
  business: {
    id: string;
    ownerId: string;
    name: string;
    slug: string;
    category: string;
    tagline: string;
    description: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    gstin: string;
    logoUrl: string | null;
    currency: string;
    isDemo: boolean;
    plan: string;
    appearance: AppearanceSettings;
    notificationPrefs: Record<string, boolean>;
  };
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: true,
      business: true,
    },
  });

  if (!session || session.expiresAt < new Date()) {
    if (session) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => null);
    }
    return null;
  }

  // Strict business ownership / isolation check
  if (session.business.ownerId !== session.user.id) {
    return null;
  }

  return {
    sessionId: session.id,
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
      phone: session.user.phone,
      preferredLang: session.user.preferredLang,
      authProvider: session.user.authProvider,
      isDemo: session.user.isDemo,
      createdAt: session.user.createdAt,
    },
    business: {
      id: session.business.id,
      ownerId: session.business.ownerId,
      name: session.business.name,
      slug: session.business.slug,
      category: session.business.category,
      tagline: session.business.tagline,
      description: session.business.description,
      email: session.business.email,
      phone: session.business.phone,
      address: session.business.address,
      city: session.business.city,
      state: session.business.state,
      gstin: session.business.gstin,
      logoUrl: session.business.logoUrl,
      currency: session.business.currency,
      isDemo: session.business.isDemo,
      plan: session.business.plan,
      appearance: sanitizeAppearance(safeJsonParse(session.business.themeSettings, DEFAULT_APPEARANCE)),
      notificationPrefs: safeJsonParse<Record<string, boolean>>(session.business.notificationPrefs, {
        lowStock: true,
        pendingPayments: true,
        newOrders: true,
        festivalReminders: true,
      }),
    },
  };
}

export async function getDemoCookieSlug(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(DEMO_CLONE_COOKIE)?.value ?? null;
}

export async function setDemoCookieSlug(slug: string) {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_CLONE_COOKIE, slug, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function getOAuthProviderStatus() {
  const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const appleConfigured = Boolean(
    process.env.APPLE_CLIENT_ID &&
      process.env.APPLE_TEAM_ID &&
      process.env.APPLE_KEY_ID &&
      process.env.APPLE_PRIVATE_KEY,
  );
  const aiConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      process.env.GROQ_API_KEY?.trim() ||
      process.env.OLLAMA_BASE_URL?.trim(),
  );

  return {
    googleConfigured,
    appleConfigured,
    aiConfigured,
    aiProvider:
      process.env.AI_PROVIDER ||
      (process.env.GROQ_API_KEY
        ? "groq"
        : process.env.OPENAI_API_KEY
          ? "openai"
          : process.env.OLLAMA_BASE_URL
            ? "ollama"
            : "gemini"),
  };
}
