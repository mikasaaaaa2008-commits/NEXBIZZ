import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext } from "@/lib/auth";
import { computeBusinessOverview } from "@/lib/analytics-engine";
import {
  findRouteForCommand,
  getWebsiteExplanationSummary,
  NEXBIZ_SIDEBAR_ROUTES,
  UPGRADE_ROUTE,
} from "@/lib/nexbiz-features";
import { formatCurrency, safeJsonParse } from "@/lib/utils";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  action?: {
    type: "NAVIGATE" | "CONFIRM_REMINDER" | "CONFIRM_CAMPAIGN";
    label: string;
    href?: string;
    payload?: Record<string, string>;
  };
};

// Sliding-window rate limit map per user/IP (25 req / 60s)
const rateMap = new Map<string, number[]>();
function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const recent = (rateMap.get(key) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 25) return false;
  recent.push(now);
  rateMap.set(key, recent);
  return true;
}

function isAiConfigured(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      process.env.GROQ_API_KEY?.trim() ||
      process.env.OLLAMA_BASE_URL?.trim(),
  );
}

function buildSystemPrompt(contextText: string) {
  const featureLines = [...NEXBIZ_SIDEBAR_ROUTES, UPGRADE_ROUTE]
    .map((r) => `- ${r.title} (${r.href}): ${r.description}`)
    .join("\n");

  return `You are Jarvis, the intelligent AI Business & General Knowledge Assistant built inside NEXBIZ ("One Platform. Every Business. Endless Possibilities.").

Capabilities & Rules:
1. You can answer ANY question naturally — general knowledge, science, history, coding, technology, education, creative writing, math, planning, daily advice, AND business strategy or NEXBIZ operations.
2. Reply in the same language or style the user writes in (English, Hindi, Hinglish, etc.).
3. Avoid decorative emojis in responses because your replies are spoken aloud via text-to-speech.
4. Do not echo, repeat, or playfully loop back previous errors or repeated phrases — stay direct, clear, and helpful.
5. Never invent live real-time sensor/web data (such as today's live weather temperature); if asked for live weather or real-time prices you don't have tools for, briefly state you don't have live web/weather feed access and offer helpful related guidance.
6. Never invent non-existent NEXBIZ pages or features. Only reference modules from the verified feature map below when discussing NEXBIZ:
${featureLines}
7. When the user asks to open or navigate to a module, keep your response concise and helpful.
8. For sensitive modifications (deleting records, publishing campaigns, sending customer messages), ask the user for explicit confirmation first.
9. Current authenticated workspace context (if signed in):
${contextText}

Keep responses accurate, concise, helpful, and conversational.`;
}

async function discoverGeminiFlashModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
    );
    if (!res.ok) return [];
    const data = await res.json();
    const models = Array.isArray(data?.models) ? data.models : [];
    const usable: string[] = [];
    for (const m of models) {
      const methods: string[] = Array.isArray(m.supportedGenerationMethods)
        ? m.supportedGenerationMethods
        : [];
      const rawName = String(m.name || "").replace(/^models\//, "");
      if (methods.includes("generateContent") && rawName.startsWith("gemini-")) {
        usable.push(rawName);
      }
    }
    // Prefer newest flash models first, then general gemini models
    return usable.sort((a, b) => {
      const aFlash = a.includes("flash") && !a.includes("lite") ? 2 : a.includes("flash") ? 1 : 0;
      const bFlash = b.includes("flash") && !b.includes("lite") ? 2 : b.includes("flash") ? 1 : 0;
      if (aFlash !== bFlash) return bFlash - aFlash;
      return b.localeCompare(a, undefined, { numeric: true });
    });
  } catch {
    return [];
  }
}

async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string,
): Promise<{ reply: string; providerUsed: string; resolvedModel: string }> {
  const staticCandidates = [
    model,
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
  ];
  const modelsToTry = staticCandidates.filter(
    (m, i, arr) => Boolean(m) && arr.indexOf(m) === i,
  );

  const trySingleModel = async (m: string) => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const contents = [
      ...history.slice(-12).map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      })),
      { role: "user", parts: [{ text: userMessage }] },
    ];

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
      }),
    });

    if (res.ok) {
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return {
          ok: true as const,
          reply: String(text).trim(),
          providerUsed: `Gemini (${m})`,
          resolvedModel: m,
        };
      }
    }
    return {
      ok: false as const,
      status: res.status,
      errText: `Gemini ${m} (${res.status}): ${(await res.text()).slice(0, 180)}`,
    };
  };

  let lastErr = "";
  let lastStatus = 0;
  let shouldDiscover = false;
  for (const m of modelsToTry) {
    const out = await trySingleModel(m);
    if (out.ok) return out;
    lastErr = out.errText;
    lastStatus = out.status;
    // Retry/fallthrough on 404 (retired), 503 (high demand), 429 (quota), 500 (transient)
    if (out.status === 404 || out.status === 503 || out.status === 429 || out.status === 500) {
      shouldDiscover = true;
    } else {
      break;
    }
  }

  // Dynamic fallback: query Google's live models list if candidates were unavailable or busy
  if (shouldDiscover) {
    const liveModels = await discoverGeminiFlashModels(apiKey);
    for (const m of liveModels) {
      if (modelsToTry.includes(m)) continue;
      const out = await trySingleModel(m);
      if (out.ok) return out;
      lastErr = out.errText;
      lastStatus = out.status;
      if (![404, 503, 429, 500].includes(out.status)) break;
    }
  }

  const err = new Error(lastErr || "Gemini API request failed") as Error & { status?: number };
  err.status = lastStatus;
  throw err;
}

async function callOpenAICompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  label: string,
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string,
): Promise<{ reply: string; providerUsed: string }> {
  const cleanBase = baseUrl.replace(/\/$/, "");
  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: userMessage },
  ];

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const res = await fetch(`${cleanBase}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${label} API error (${res.status}): ${errText.slice(0, 180)}`);
  }
  const json = await res.json();
  const text = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${label} returned an empty response.`);
  return { reply: String(text).trim(), providerUsed: `${label} (${model})` };
}

async function callConfiguredAIModel(
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string,
): Promise<{ reply: string; providerUsed: string } | null> {
  const preferred = (process.env.AI_PROVIDER || "").toLowerCase();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const ollamaUrl = process.env.OLLAMA_BASE_URL?.trim();

  if (preferred === "groq" && groqKey) {
    return callOpenAICompatible(
      "https://api.groq.com/openai/v1",
      groqKey,
      process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      "Groq",
      systemPrompt,
      history,
      userMessage,
    );
  }
  if (preferred === "openai" && openaiKey) {
    return callOpenAICompatible(
      process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
      openaiKey,
      process.env.OPENAI_MODEL || "gpt-4o-mini",
      "OpenAI",
      systemPrompt,
      history,
      userMessage,
    );
  }
  if (preferred === "ollama" && ollamaUrl) {
    return callOpenAICompatible(
      `${ollamaUrl.replace(/\/$/, "")}/v1`,
      "",
      process.env.OLLAMA_MODEL || "llama3.2",
      "Ollama Local",
      systemPrompt,
      history,
      userMessage,
    );
  }

  if (geminiKey) {
    return callGemini(
      geminiKey,
      process.env.GEMINI_MODEL || "gemini-3.8-flash",
      systemPrompt,
      history,
      userMessage,
    );
  }
  if (groqKey) {
    return callOpenAICompatible(
      "https://api.groq.com/openai/v1",
      groqKey,
      process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      "Groq",
      systemPrompt,
      history,
      userMessage,
    );
  }
  if (openaiKey) {
    return callOpenAICompatible(
      process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
      openaiKey,
      process.env.OPENAI_MODEL || "gpt-4o-mini",
      "OpenAI",
      systemPrompt,
      history,
      userMessage,
    );
  }
  if (ollamaUrl) {
    return callOpenAICompatible(
      `${ollamaUrl.replace(/\/$/, "")}/v1`,
      "",
      process.env.OLLAMA_MODEL || "llama3.2",
      "Ollama Local",
      systemPrompt,
      history,
      userMessage,
    );
  }

  return null;
}

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const latest = await prisma.jarvisConversation.findFirst({
    where: { userId: auth.user.id, businessId: auth.business.id },
    orderBy: { updatedAt: "desc" },
  });

  const messages = latest
    ? safeJsonParse<ChatMessage[]>(latest.messagesJson, [])
    : [];

  return NextResponse.json({
    conversationId: latest?.id ?? null,
    messages,
    aiConfigured: isAiConfigured(),
  });
}

export async function DELETE() {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.jarvisConversation.deleteMany({
    where: { userId: auth.user.id, businessId: auth.business.id },
  });

  return NextResponse.json({ ok: true });
}

// Local setup helper: verify and save AI provider key to server .env without exposing it to browser
export async function PUT(req: Request) {
  const auth = await getAuthContext();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (process.env.VERCEL === "1") {
    return NextResponse.json(
      { error: "On Vercel production, configure AI API keys inside Vercel Project Environment Variables." },
      { status: 403 },
    );
  }

  try {
    const body = await req.json();
    let provider = String(body.provider || "auto").toLowerCase();
    const apiKey = String(body.apiKey || "").trim();
    const ollamaUrl = String(body.ollamaUrl || "http://127.0.0.1:11434").trim();
    const model = String(body.model || "").trim();

    if (provider === "auto") {
      if (apiKey.startsWith("AIza")) provider = "gemini";
      else if (apiKey.startsWith("gsk_")) provider = "groq";
      else if (apiKey.startsWith("sk-")) provider = "openai";
      else provider = "gemini";
    }

    if (provider !== "ollama" && !apiKey) {
      return NextResponse.json({ error: "Please paste a valid API key." }, { status: 400 });
    }

    // Verify with a real minimal test ping (or models.list check on transient 503) before saving
    let resolvedModel = model;
    let transientNotice = "";
    if (provider === "gemini") {
      try {
        const testOut = await callGemini(apiKey, model || "gemini-3.8-flash", "Reply OK.", [], "Ping");
        resolvedModel = testOut.resolvedModel;
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 503 || status === 429) {
          const liveModels = await discoverGeminiFlashModels(apiKey);
          if (liveModels.length === 0) throw err;
          resolvedModel = liveModels[0];
          transientNotice = ` (Note: Gemini had a temporary ${status} traffic spike, so your key was verified via Models API and saved cleanly — send a message now!)`;
        } else {
          throw err;
        }
      }
      process.env.AI_PROVIDER = "gemini";
      process.env.GEMINI_API_KEY = apiKey;
      process.env.GEMINI_MODEL = resolvedModel;
    } else if (provider === "groq") {
      await callOpenAICompatible(
        "https://api.groq.com/openai/v1",
        apiKey,
        model || "llama-3.3-70b-versatile",
        "Groq",
        "Reply OK.",
        [],
        "Ping",
      );
      process.env.AI_PROVIDER = "groq";
      process.env.GROQ_API_KEY = apiKey;
      if (model) process.env.GROQ_MODEL = model;
    } else if (provider === "openai") {
      await callOpenAICompatible(
        "https://api.openai.com/v1",
        apiKey,
        model || "gpt-4o-mini",
        "OpenAI",
        "Reply OK.",
        [],
        "Ping",
      );
      process.env.AI_PROVIDER = "openai";
      process.env.OPENAI_API_KEY = apiKey;
      if (model) process.env.OPENAI_MODEL = model;
    } else if (provider === "ollama") {
      await callOpenAICompatible(
        `${ollamaUrl.replace(/\/$/, "")}/v1`,
        "",
        model || "llama3.2",
        "Ollama",
        "Reply OK.",
        [],
        "Ping",
      );
      process.env.AI_PROVIDER = "ollama";
      process.env.OLLAMA_BASE_URL = ollamaUrl;
      if (model) process.env.OLLAMA_MODEL = model;
    }

    // Persist to local .env safely
    const envPath = path.join(process.cwd(), ".env");
    let envRaw = await fs.readFile(envPath, "utf8").catch(() => "");
    const upsert = (key: string, val: string) => {
      const line = `${key}="${val.replace(/"/g, '\\"')}"`;
      const rx = new RegExp(`^${key}=.*$`, "m");
      envRaw = rx.test(envRaw) ? envRaw.replace(rx, line) : `${envRaw.trimEnd()}\n${line}\n`;
    };
    upsert("AI_PROVIDER", provider);
    if (provider === "gemini") upsert("GEMINI_API_KEY", apiKey);
    if (provider === "groq") upsert("GROQ_API_KEY", apiKey);
    if (provider === "openai") upsert("OPENAI_API_KEY", apiKey);
    if (provider === "ollama") upsert("OLLAMA_BASE_URL", ollamaUrl);
    if (resolvedModel || model) {
      const mKey =
        provider === "groq"
          ? "GROQ_MODEL"
          : provider === "openai"
            ? "OPENAI_MODEL"
            : provider === "ollama"
              ? "OLLAMA_MODEL"
              : "GEMINI_MODEL";
      upsert(mKey, resolvedModel || model);
    }
    await fs.writeFile(envPath, envRaw, "utf8");

    return NextResponse.json({
      ok: true,
      aiConfigured: true,
      provider,
      message: `Verified and connected ${provider.toUpperCase()} AI! Ask Jarvis anything now.${transientNotice}`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Verification failed: ${err.message}`
            : "Failed to verify AI provider key.",
      },
      { status: 400 },
    );
  }
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  const body = await req.json().catch(() => ({}));
  const message = String(body.message || "").trim();
  const confirmAction = body.confirmAction as
    | { type: string; payload?: Record<string, string> }
    | undefined;

  const rateKey = auth ? auth.user.id : "public";
  if (!checkRateLimit(rateKey)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a few seconds before asking Jarvis again." },
      { status: 429 },
    );
  }

  // Handle confirmed sensitive actions
  if (confirmAction && auth) {
    if (confirmAction.type === "CONFIRM_REMINDER" && confirmAction.payload?.title) {
      const reminder = await prisma.reminder.create({
        data: {
          businessId: auth.business.id,
          title: confirmAction.payload.title,
          category: confirmAction.payload.category || "Jarvis",
          dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
          createdBy: "JARVIS",
        },
      });
      return NextResponse.json({
        reply: `Confirmed and created reminder: "${reminder.title}". You can review it on your Business Owner or Dashboard view.`,
        providerUsed: "NEXBIZ Action Engine",
        aiConfigured: isAiConfigured(),
      });
    }
  }

  if (!message) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }

  const lower = message.toLowerCase();

  // 1. Exit phrases
  if (lower === "stop jarvis" || lower === "goodbye jarvis") {
    return NextResponse.json({
      reply: "Standing by. Say 'Hey Jarvis' or click the orb whenever you need me.",
      endSession: true,
      aiConfigured: isAiConfigured(),
    });
  }

  // 2. Website Explanation Mode
  if (
    lower.includes("explain nexbiz") ||
    lower.includes("tell me about this website") ||
    lower.includes("what is nexbiz") ||
    lower.includes("explain this website")
  ) {
    const reply = getWebsiteExplanationSummary();
    return NextResponse.json({
      reply,
      providerUsed: "NEXBIZ Verified Feature Map",
      aiConfigured: isAiConfigured(),
    });
  }

  // 3. Explicit Website Navigation Commands ("open ...", "show ...", "go to ...")
  const isNavVerb =
    /\b(open|go to|navigate|show me|take me to|switch to)\b/.test(lower);
  if (isNavVerb) {
    const target = findRouteForCommand(lower);
    if (target) {
      const reply = auth
        ? `Opening ${target.title} — ${target.description}`
        : `${target.title} (${target.href}) is part of the authenticated NEXBIZ workspace. Would you like to explore the live Sweet Crumbs Bakery demo or sign in?`;
      return NextResponse.json({
        reply,
        action: auth
          ? { type: "NAVIGATE", label: `Open ${target.title}`, href: target.href }
          : { type: "NAVIGATE", label: "Explore Demo Business", href: "/demo" },
        providerUsed: "NEXBIZ Navigation",
        aiConfigured: isAiConfigured(),
      });
    }
  }

  // 4. Build live workspace context when authenticated
  let contextText = "Public visitor (not signed in to a private business workspace).";
  let overview: Awaited<ReturnType<typeof computeBusinessOverview>> | null = null;
  let history: ChatMessage[] = [];
  let convoId: string | null = null;

  if (auth) {
    overview = await computeBusinessOverview(auth.business.id, "all");
    const cur = auth.business.currency;
    contextText = [
      `Business: ${auth.business.name} (${auth.business.category}, Currency: ${cur}, Plan: ${auth.business.plan}, Demo: ${auth.business.isDemo})`,
      `Owner: ${auth.user.name}`,
      `Total Revenue: ${formatCurrency(overview.kpis.totalRevenue, cur)}`,
      `Total Expenses: ${formatCurrency(overview.kpis.totalExpenses, cur)}`,
      `Net Profit: ${formatCurrency(overview.kpis.netProfit, cur)}`,
      `Pending Receivables: ${formatCurrency(overview.kpis.pendingPayments, cur)}`,
      `Pending Payables: ${formatCurrency(overview.kpis.pendingPayables, cur)}`,
      `Customers: ${overview.kpis.totalCustomers} | Total Orders: ${overview.kpis.totalOrders}`,
      `Low-Stock Alerts (${overview.kpis.lowStockAlerts}): ${overview.lowStockProducts.map((p) => `${p.name} (${p.stock} left)`).join(", ") || "None"}`,
      `Top Product: ${overview.kpis.bestProduct ? `${overview.kpis.bestProduct.name} (${formatCurrency(overview.kpis.bestProduct.revenue, cur)})` : "None yet"}`,
      `Health Score: ${overview.health.overallScore !== null ? `${overview.health.overallScore}/100` : "Insufficient data yet"}`,
    ].join("\n");

    const latest = await prisma.jarvisConversation.findFirst({
      where: { userId: auth.user.id, businessId: auth.business.id },
      orderBy: { updatedAt: "desc" },
    });
    if (latest) {
      convoId = latest.id;
      history = safeJsonParse<ChatMessage[]>(latest.messagesJson, []);
    }
  }

  // 5. Reminder creation confirmation check
  if (auth && /\b(create|add|set)\b.*\breminder\b/.test(lower)) {
    const cleanedTitle =
      message
        .replace(/^(please\s+)?(create|add|set)\s+(a\s+)?reminder\s*(to|for|:)?\s*/i, "")
        .trim() || "Follow up on pending business task";
    return NextResponse.json({
      reply: `Would you like me to save this reminder to your workspace?\n\n"${cleanedTitle}"`,
      action: {
        type: "CONFIRM_REMINDER",
        label: "Confirm & Save Reminder",
        payload: { title: cleanedTitle, category: "Jarvis" },
      },
      providerUsed: "NEXBIZ Action Gate",
      aiConfigured: isAiConfigured(),
    });
  }

  // 6. Call Genuine AI Model (Gemini, Groq, OpenAI, or Ollama) when configured
  const aiConfigured = isAiConfigured();
  let finalReply = "";
  let providerUsed = "Database Summary";

  if (aiConfigured) {
    try {
      const modelOut = await callConfiguredAIModel(
        buildSystemPrompt(contextText),
        history,
        message,
      );
      if (modelOut) {
        finalReply = modelOut.reply;
        providerUsed = modelOut.providerUsed;
      }
    } catch (err) {
      console.error("AI provider error:", err);
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Failed to contact configured AI model provider.",
          aiConfigured,
        },
        { status: 502 },
      );
    }
  }

  // 7. Honest response if AI key is missing
  if (!finalReply) {
    if (
      auth &&
      overview &&
      /\b(revenue|sales|expense|profit|pending|payment|receivable|stock|inventory|product|health|business|report|summary)\b/.test(
        lower,
      )
    ) {
      const cur = auth.business.currency;
      finalReply = [
        `Live workspace summary for **${auth.business.name}** (computed directly from your database):`,
        `• Revenue: ${formatCurrency(overview.kpis.totalRevenue, cur)} | Expenses: ${formatCurrency(overview.kpis.totalExpenses, cur)} | Net Profit: ${formatCurrency(overview.kpis.netProfit, cur)}`,
        `• Pending Receivables: ${formatCurrency(overview.kpis.pendingPayments, cur)} | Low-Stock SKUs: ${overview.kpis.lowStockAlerts}`,
        overview.kpis.bestProduct
          ? `• Best-Performing Product: ${overview.kpis.bestProduct.name} (${formatCurrency(overview.kpis.bestProduct.revenue, cur)})`
          : "• Add products & orders to unlock product ranking.",
        "",
        "To ask Jarvis anything (general knowledge, Hindi/English Q&A, creative writing, coding, etc.), paste a free Google Gemini or Groq API key in the setup box above.",
      ].join("\n");
      providerUsed = "Live Database Metrics (AI key not set)";
    } else {
      finalReply = [
        "Jarvis AI requires a live AI model key (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY`, or local `OLLAMA_BASE_URL`) so it can genuinely answer anything instead of returning fake hardcoded responses.",
        "",
        "Paste a free Gemini API key (`https://aistudio.google.com/apikey`) in the **Connect Jarvis AI** bar right above this chat — it verifies and activates immediately!",
      ].join("\n");
      providerUsed = "AI Key Required";
    }
  }

  // Persist conversation history for signed-in users
  if (auth) {
    const nextHistory: ChatMessage[] = [
      ...history.slice(-24),
      { role: "user", content: message, timestamp: new Date().toISOString() },
      { role: "assistant", content: finalReply, timestamp: new Date().toISOString() },
    ];
    if (convoId) {
      await prisma.jarvisConversation.update({
        where: { id: convoId },
        data: { messagesJson: JSON.stringify(nextHistory) },
      });
    } else {
      await prisma.jarvisConversation.create({
        data: {
          businessId: auth.business.id,
          userId: auth.user.id,
          title: `${auth.business.name} Assistant`,
          messagesJson: JSON.stringify(nextHistory),
        },
      });
    }
  }

  return NextResponse.json({
    reply: finalReply,
    providerUsed,
    aiConfigured,
  });
}
