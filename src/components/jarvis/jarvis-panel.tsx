"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Send,
  Settings2,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import JarvisOrb, { JarvisOrbState } from "@/components/jarvis/jarvis-orb";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassSelect,
} from "@/components/glass/glass-primitives";

export interface JarvisMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  providerUsed?: string;
  action?: {
    type: "NAVIGATE" | "CONFIRM_REMINDER" | "CONFIRM_CAMPAIGN";
    label: string;
    href?: string;
    payload?: Record<string, string>;
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { resultIndex?: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getLocalGreeting(customGreeting?: string): string {
  if (customGreeting?.trim()) return customGreeting.trim();
  const h = new Date().getHours();
  const period = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  return `${period}. Welcome back to NEXBIZ. How can I help you today?`;
}

function stripForSpeech(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/[•`]/g, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isEchoOfLastReply(transcript: string, lastSpoken: string): boolean {
  if (!lastSpoken) return false;
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2);

  const tWords = norm(transcript);
  const sWords = new Set(norm(lastSpoken));
  if (tWords.length === 0 || sWords.size === 0) return false;

  // Reject exact greeting / prompt bleed
  const lower = transcript.toLowerCase().trim();
  if (lower === "listening" || lower === "listening go ahead" || lower === "go ahead") {
    return true;
  }

  let overlap = 0;
  for (const w of tWords) {
    if (sWords.has(w)) overlap++;
  }
  return overlap / tWords.length >= 0.45 && tWords.length >= 3;
}

export function JarvisPanel({
  mode = "full",
  onClose,
  businessName,
}: {
  mode?: "full" | "drawer";
  onClose?: () => void;
  businessName?: string;
}) {
  const router = useRouter();
  const [orbState, setOrbState] = useState<JarvisOrbState>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [messages, setMessages] = useState<JarvisMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);
  const [sessionActive, setSessionActive] = useState(true);
  const [listeningStatus, setListeningStatus] = useState<"off" | "wake" | "active">("off");
  const [micError, setMicError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [customGreeting, setCustomGreeting] = useState("");
  const [inactivitySec, setInactivitySec] = useState(120);
  const [showVoicePrefs, setShowVoicePrefs] = useState(false);
  const [showAiSetup, setShowAiSetup] = useState(false);
  const [aiKeyInput, setAiKeyInput] = useState("");
  const [aiProviderInput, setAiProviderInput] = useState("auto");
  const [aiSetupStatus, setAiSetupStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [savingAiKey, setSavingAiKey] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number>(0);
  const speakTimerRef = useRef<number>(0);
  const inactivityTimerRef = useRef<number>(0);
  const resumeTimerRef = useRef<number>(0);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Echo & duplicate-submission prevention refs
  const isSpeakingRef = useRef(false);
  const loadingRef = useRef(false);
  const desiredVoiceModeRef = useRef<"off" | "wake" | "active">("off");
  const lastSpokenTextRef = useRef("");
  const lastSpokenAtRef = useRef(0);
  const lastSentTextRef = useRef("");
  const lastSentAtRef = useRef(0);
  const startListeningRef = useRef<((modeType: "active" | "wake") => Promise<void>) | null>(null);

  loadingRef.current = loading;

  useEffect(() => {
    const savedGreeting = localStorage.getItem("nexbiz_jarvis_greeting") || "";
    const savedVoice = localStorage.getItem("nexbiz_jarvis_voice") || "";
    const savedTimeout = Number(localStorage.getItem("nexbiz_jarvis_timeout") || "120");
    setCustomGreeting(savedGreeting);
    setSelectedVoiceURI(savedVoice);
    if (Number.isFinite(savedTimeout)) setInactivitySec(savedTimeout);

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));

    if ("speechSynthesis" in window) {
      const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
      loadVoices();
      window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/jarvis")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (data) {
          setAiConfigured(Boolean(data.aiConfigured));
          if (Array.isArray(data.messages) && data.messages.length > 0) {
            setMessages(data.messages);
            return;
          }
        }
        setMessages([
          {
            role: "assistant",
            content: getLocalGreeting(localStorage.getItem("nexbiz_jarvis_greeting") || ""),
            timestamp: new Date().toISOString(),
            providerUsed: businessName ? `${businessName} Context Ready` : "NEXBIZ Jarvis",
          },
        ]);
      })
      .catch(() => {
        if (!active) return;
        setMessages([
          {
            role: "assistant",
            content: getLocalGreeting(),
            timestamp: new Date().toISOString(),
          },
        ]);
      });
    return () => {
      active = false;
    };
  }, [businessName]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, loading]);

  const stopMicMeter = useCallback(() => {
    cancelAnimationFrame(meterRafRef.current);
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => null);
    }
    audioCtxRef.current = null;
    setAudioLevel(0);
  }, []);

  const pauseRecognitionOnly = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onend = null;
      rec.onerror = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    stopMicMeter();
  }, [stopMicMeter]);

  const stopRecognition = useCallback(() => {
    desiredVoiceModeRef.current = "off";
    window.clearTimeout(resumeTimerRef.current);
    pauseRecognitionOnly();
    setListeningStatus("off");
    setWakeWordEnabled(false);
    setOrbState((prev) => (prev === "listening" ? (sessionActive ? "idle" : "inactive") : prev));
  }, [pauseRecognitionOnly, sessionActive]);

  const stopSpeaking = useCallback(() => {
    window.clearInterval(speakTimerRef.current);
    window.clearTimeout(resumeTimerRef.current);
    isSpeakingRef.current = false;
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setAudioLevel(0);
    setOrbState((prev) => (prev === "speaking" ? (sessionActive ? "idle" : "inactive") : prev));
  }, [sessionActive]);

  useEffect(() => {
    return () => {
      pauseRecognitionOnly();
      stopSpeaking();
      window.clearTimeout(inactivityTimerRef.current);
    };
  }, [pauseRecognitionOnly, stopSpeaking]);

  const resetInactivityTimer = useCallback(() => {
    window.clearTimeout(inactivityTimerRef.current);
    if (inactivitySec <= 0) return;
    inactivityTimerRef.current = window.setTimeout(() => {
      stopRecognition();
      stopSpeaking();
      setSessionActive(false);
      setOrbState("inactive");
    }, inactivitySec * 1000);
  }, [inactivitySec, stopRecognition, stopSpeaking]);

  const speakText = useCallback(
    (text: string) => {
      if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      const cleaned = stripForSpeech(text);
      if (!cleaned) return;

      // Critical echo prevention: halt SpeechRecognition BEFORE speaking aloud
      pauseRecognitionOnly();
      window.clearInterval(speakTimerRef.current);
      window.clearTimeout(resumeTimerRef.current);
      window.speechSynthesis.cancel();

      isSpeakingRef.current = true;
      lastSpokenTextRef.current = cleaned;
      lastSpokenAtRef.current = Date.now();

      const utter = new SpeechSynthesisUtterance(cleaned);
      if (selectedVoiceURI) {
        const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
        if (chosen) utter.voice = chosen;
      }
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.onstart = () => {
        isSpeakingRef.current = true;
        setOrbState("speaking");
        window.clearInterval(speakTimerRef.current);
        speakTimerRef.current = window.setInterval(() => {
          setAudioLevel(0.28 + Math.random() * 0.45);
        }, 90);
      };
      const finishSpeech = () => {
        window.clearInterval(speakTimerRef.current);
        setAudioLevel(0);
        lastSpokenAtRef.current = Date.now();
        // Wait 650ms acoustic tail cooldown before letting mic reopen
        resumeTimerRef.current = window.setTimeout(() => {
          isSpeakingRef.current = false;
          if (desiredVoiceModeRef.current !== "off" && startListeningRef.current) {
            startListeningRef.current(desiredVoiceModeRef.current);
          } else {
            setOrbState("idle");
          }
        }, 650);
      };
      utter.onend = finishSpeech;
      utter.onerror = finishSpeech;
      window.speechSynthesis.speak(utter);
    },
    [muted, pauseRecognitionOnly, selectedVoiceURI, voices],
  );

  const sendMessage = useCallback(
    async (rawText: string, source: "text" | "voice" = "text") => {
      const text = rawText.trim();
      if (!text || loadingRef.current) return;

      // Prevent accidental acoustic echo or double-send within 2 seconds
      if (source === "voice") {
        if (isSpeakingRef.current) return;
        const withinEchoWindow = Date.now() - lastSpokenAtRef.current < 16000;
        if (withinEchoWindow && isEchoOfLastReply(text, lastSpokenTextRef.current)) {
          return;
        }
      }
      if (text === lastSentTextRef.current && Date.now() - lastSentAtRef.current < 2000) {
        return;
      }
      lastSentTextRef.current = text;
      lastSentAtRef.current = Date.now();

      setSessionActive(true);
      resetInactivityTimer();
      setInput("");
      setMessages((prev) => [
        ...prev,
        { role: "user", content: text, timestamp: new Date().toISOString() },
      ]);
      setLoading(true);
      loadingRef.current = true;
      setOrbState("processing");

      // Pause active mic while waiting for model + speaking response
      if (source === "voice") {
        pauseRecognitionOnly();
      }

      try {
        const res = await fetch("/api/jarvis", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Jarvis request failed");
        }
        if (typeof data.aiConfigured === "boolean") setAiConfigured(data.aiConfigured);

        if (data.endSession) {
          stopRecognition();
          setSessionActive(false);
          setOrbState("inactive");
        } else {
          setOrbState("idle");
        }

        const assistantMsg: JarvisMessage = {
          role: "assistant",
          content: data.reply,
          timestamp: new Date().toISOString(),
          providerUsed: data.providerUsed,
          action: data.action,
        };
        setMessages((prev) => [...prev, assistantMsg]);

        if (data.action?.type === "NAVIGATE" && data.action.href) {
          router.push(data.action.href);
        }
        speakText(data.reply);
      } catch (err) {
        setOrbState("idle");
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: err instanceof Error ? err.message : "Unable to reach Jarvis right now.",
            timestamp: new Date().toISOString(),
          },
        ]);
        if (desiredVoiceModeRef.current !== "off" && startListeningRef.current) {
          startListeningRef.current(desiredVoiceModeRef.current);
        }
      } finally {
        setLoading(false);
        loadingRef.current = false;
      }
    },
    [pauseRecognitionOnly, resetInactivityTimer, router, speakText, stopRecognition],
  );

  const handleConfirmAction = async (action: NonNullable<JarvisMessage["action"]>) => {
    if (action.type === "NAVIGATE" && action.href) {
      router.push(action.href);
      return;
    }
    setOrbState("processing");
    const res = await fetch("/api/jarvis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmAction: action }),
    });
    const data = await res.json();
    setOrbState("idle");
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: data.reply || "Action confirmed.",
        timestamp: new Date().toISOString(),
        providerUsed: data.providerUsed,
      },
    ]);
  };

  const startMicAnalyzer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      micStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(buf);
        const avg = buf.reduce((s, v) => s + v, 0) / buf.length;
        setAudioLevel(Math.min(1, avg / 75));
        meterRafRef.current = requestAnimationFrame(tick);
      };
      meterRafRef.current = requestAnimationFrame(tick);
    } catch {
      // SpeechRecognition may still work or trigger permission denial
    }
  };

  const startListening = useCallback(
    async (modeType: "active" | "wake") => {
      setMicError(null);
      const w = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!SR) {
        setMicError(
          "Browser voice recognition (Web Speech API) is unavailable here. Use text input below — Jarvis answers identically.",
        );
        return;
      }

      if (isSpeakingRef.current || loadingRef.current) return;

      pauseRecognitionOnly();
      desiredVoiceModeRef.current = modeType;

      const rec = new SR();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = "en-IN";

      let awake = modeType === "active";
      setListeningStatus(modeType);
      setOrbState(modeType === "active" ? "listening" : "idle");
      if (modeType === "active") await startMicAnalyzer();

      let lastProcessedIdx = -1;

      rec.onresult = (event) => {
        if (isSpeakingRef.current || loadingRef.current) return;
        const idx = event.results.length - 1;
        if (idx <= lastProcessedIdx) return;
        const item = event.results[idx];
        if (!item?.isFinal) return;
        lastProcessedIdx = idx;

        const transcript = item[0]?.transcript?.trim() || "";
        if (!transcript) return;
        const lower = transcript.toLowerCase();

        if (lower.includes("stop jarvis") || lower.includes("goodbye jarvis")) {
          sendMessage(transcript, "voice");
          return;
        }

        if (!awake) {
          if (lower.includes("hey jarvis") || lower.includes("jarvis")) {
            awake = true;
            desiredVoiceModeRef.current = "active";
            setListeningStatus("active");
            setOrbState("listening");
            const stripped = transcript.replace(/hey jarvis[:,]?\s*/i, "").trim();
            if (stripped) {
              sendMessage(stripped, "voice");
            } else {
              // Do NOT speak "Listening. Go ahead." aloud when mic is opening (prevents mic self-echo)
              startMicAnalyzer();
            }
          }
          return;
        }

        sendMessage(transcript, "voice");
      };

      rec.onerror = (ev) => {
        if (ev.error === "aborted") return;
        setMicError(
          ev.error === "not-allowed"
            ? "Microphone permission was denied. Allow microphone access or type your message below."
            : `Voice input paused (${ev.error}).`,
        );
        stopRecognition();
      };

      rec.onend = () => {
        stopMicMeter();
        if (!isSpeakingRef.current && !loadingRef.current) {
          setListeningStatus("off");
          setOrbState((prev) => (prev === "listening" ? "idle" : prev));
        }
      };

      try {
        rec.start();
        recognitionRef.current = rec;
        resetInactivityTimer();
      } catch {
        setMicError("Unable to start microphone recognition.");
      }
    },
    [pauseRecognitionOnly, resetInactivityTimer, sendMessage, stopMicMeter, stopRecognition],
  );

  startListeningRef.current = startListening;

  const quickPrompts = useMemo(
    () => [
      "Explain NEXBIZ",
      "Summarize revenue and pending payments",
      "Open Smart Khata",
      "Show Inventory",
      "Give me 3 pricing ideas",
    ],
    [],
  );

  const savePrefs = () => {
    localStorage.setItem("nexbiz_jarvis_greeting", customGreeting);
    localStorage.setItem("nexbiz_jarvis_voice", selectedVoiceURI);
    localStorage.setItem("nexbiz_jarvis_timeout", String(inactivitySec));
    setShowVoicePrefs(false);
  };

  const handleClearChat = async () => {
    stopSpeaking();
    await fetch("/api/jarvis", { method: "DELETE" }).catch(() => null);
    lastSpokenTextRef.current = "";
    lastSentTextRef.current = "";
    setMessages([
      {
        role: "assistant",
        content: getLocalGreeting(customGreeting),
        timestamp: new Date().toISOString(),
        providerUsed: businessName ? `${businessName} Fresh Session` : "NEXBIZ Jarvis",
      },
    ]);
  };

  const handleConnectAiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiSetupStatus(null);
    setSavingAiKey(true);
    try {
      const res = await fetch("/api/jarvis", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: aiProviderInput,
          apiKey: aiProviderInput === "ollama" ? "" : aiKeyInput,
          ollamaUrl: aiProviderInput === "ollama" ? aiKeyInput || "http://127.0.0.1:11434" : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiSetupStatus({ type: "err", text: data.error || "Unable to verify key." });
        return;
      }
      setAiConfigured(true);
      setAiKeyInput("");
      setShowAiSetup(false);
      setAiSetupStatus({ type: "ok", text: data.message });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.message,
          timestamp: new Date().toISOString(),
          providerUsed: "Jarvis AI Activated",
        },
      ]);
    } catch {
      setAiSetupStatus({ type: "err", text: "Network error while verifying AI key." });
    } finally {
      setSavingAiKey(false);
    }
  };

  return (
    <div className={mode === "drawer" ? "flex h-full flex-col gap-3" : "grid gap-6 lg:grid-cols-12"}>
      {/* Left: Animated Silver Particle Orb & Voice Controls */}
      <GlassCard
        variant="elevated"
        className={
          mode === "drawer"
            ? "flex flex-col items-center p-4"
            : "flex flex-col items-center justify-between p-6 lg:col-span-5"
        }
      >
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                listeningStatus === "active"
                  ? "bg-emerald-400 animate-pulse"
                  : listeningStatus === "wake"
                    ? "bg-sky-300 animate-pulse"
                    : orbState === "processing"
                      ? "bg-amber-300 animate-pulse"
                      : orbState === "inactive"
                        ? "bg-slate-600"
                        : "bg-slate-300"
              }`}
            />
            <span className="text-xs font-medium uppercase tracking-widest text-slate-300">
              Jarvis · {orbState}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleClearChat}
              title="Clear chat history"
              aria-label="Clear chat history"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowVoicePrefs((v) => !v)}
              aria-label="Voice and greeting settings"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Settings2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMuted((m) => !m);
                if (!muted) stopSpeaking();
              }}
              aria-label={muted ? "Unmute Jarvis voice" : "Mute Jarvis voice"}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            {onClose && (
              <button
                type="button"
                onClick={() => {
                  stopRecognition();
                  stopSpeaking();
                  onClose();
                }}
                aria-label="Close Jarvis"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="my-2 flex flex-col items-center">
          <JarvisOrb
            state={orbState}
            audioLevel={audioLevel}
            size={mode === "drawer" ? 130 : 250}
            particleCount={mode === "drawer" ? 900 : 1700}
          />
          {listeningStatus !== "off" && (
            <GlassBadge tone="positive" className="mt-1">
              <Radio className="h-3 w-3" />
              {listeningStatus === "wake"
                ? 'Listening for "Hey Jarvis"'
                : "Microphone active — speak naturally"}
            </GlassBadge>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {listeningStatus === "active" ? (
            <GlassButton variant="danger" size="sm" onClick={stopRecognition}>
              <MicOff className="h-3.5 w-3.5" />
              Stop Mic
            </GlassButton>
          ) : (
            <GlassButton
              variant="primary"
              size="sm"
              onClick={() => startListening("active")}
              disabled={!speechSupported}
            >
              <Mic className="h-3.5 w-3.5" />
              Push to Talk
            </GlassButton>
          )}

          {speechSupported && (
            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => {
                if (wakeWordEnabled) {
                  setWakeWordEnabled(false);
                  stopRecognition();
                } else {
                  setWakeWordEnabled(true);
                  startListening("wake");
                }
              }}
            >
              <Radio className="h-3.5 w-3.5" />
              {wakeWordEnabled ? "Wake Word On" : '"Hey Jarvis" Mode'}
            </GlassButton>
          )}

          {orbState === "speaking" && (
            <GlassButton variant="secondary" size="sm" onClick={stopSpeaking}>
              <Square className="h-3 w-3" />
              Stop Voice
            </GlassButton>
          )}
        </div>

        {micError && (
          <p className="mt-2 text-center text-[11px] text-amber-300/90">{micError}</p>
        )}
        {!speechSupported && (
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Voice capture uses browser Web Speech API; use text controls if unsupported in your browser.
          </p>
        )}

        {showVoicePrefs && (
          <div className="mt-4 w-full space-y-2.5 rounded-xl border border-white/10 bg-black/40 p-3 text-xs">
            <div>
              <label className="mb-1 block text-slate-400">Custom Greeting</label>
              <GlassInput
                value={customGreeting}
                onChange={(e) => setCustomGreeting(e.target.value)}
                placeholder="Leave blank for automatic time-of-day greeting"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-slate-400">Voice</label>
                <GlassSelect
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                >
                  <option value="">System Default</option>
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </GlassSelect>
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Inactivity Sleep</label>
                <GlassSelect
                  value={String(inactivitySec)}
                  onChange={(e) => setInactivitySec(Number(e.target.value))}
                >
                  <option value="60">60 seconds</option>
                  <option value="120">2 minutes</option>
                  <option value="300">5 minutes</option>
                  <option value="0">Never</option>
                </GlassSelect>
              </div>
            </div>
            <div className="flex justify-end">
              <GlassButton size="sm" variant="primary" onClick={savePrefs}>
                Save Voice Settings
              </GlassButton>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Right: Conversation Stream & Prompt Controls */}
      <GlassCard
        className={
          mode === "drawer"
            ? "flex min-h-0 flex-1 flex-col p-4"
            : "flex h-[600px] flex-col p-5 lg:col-span-7"
        }
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Jarvis Intelligence Stream
            </h2>
            <p className="text-[11px] text-slate-400">
              Ask business questions, general knowledge, navigation commands, or &ldquo;Explain NEXBIZ&rdquo;.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {aiConfigured === false && (
              <GlassButton
                size="sm"
                variant="primary"
                onClick={() => setShowAiSetup((s) => !s)}
              >
                Connect AI Key
              </GlassButton>
            )}
            <GlassBadge tone={aiConfigured ? "positive" : "warning"}>
              {aiConfigured ? "Live AI Model Connected" : "AI Key Needed"}
            </GlassBadge>
          </div>
        </div>

        {(showAiSetup || aiConfigured === false) && (
          <form
            onSubmit={handleConnectAiKey}
            className="mb-3 space-y-2 rounded-xl border border-amber-300/20 bg-amber-500/[0.06] p-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-amber-100">
                Activate Open-Ended Jarvis AI (Free Gemini / Groq key or OpenAI / Ollama)
              </span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-sky-300 underline hover:text-sky-200"
              >
                Get Free Gemini Key →
              </a>
            </div>
            <div className="flex flex-wrap gap-2">
              <GlassSelect
                value={aiProviderInput}
                onChange={(e) => setAiProviderInput(e.target.value)}
                className="w-32 h-9 text-xs"
              >
                <option value="auto">Auto-Detect</option>
                <option value="gemini">Gemini</option>
                <option value="groq">Groq</option>
                <option value="openai">OpenAI</option>
                <option value="ollama">Ollama Local</option>
              </GlassSelect>
              <GlassInput
                type={aiProviderInput === "ollama" ? "text" : "password"}
                value={aiKeyInput}
                onChange={(e) => setAiKeyInput(e.target.value)}
                placeholder={
                  aiProviderInput === "ollama"
                    ? "http://127.0.0.1:11434"
                    : "Paste Gemini (AIza...), Groq (gsk_...), or OpenAI (sk-...) key"
                }
                className="h-9 flex-1 min-w-[180px] text-xs"
              />
              <GlassButton type="submit" size="sm" variant="primary" disabled={savingAiKey}>
                {savingAiKey ? "Verifying..." : "Activate AI"}
              </GlassButton>
            </div>
            {aiSetupStatus && (
              <p className={aiSetupStatus.type === "err" ? "text-rose-300" : "text-emerald-200"}>
                {aiSetupStatus.text}
              </p>
            )}
          </form>
        )}

        <div ref={chatScrollRef} className="flex-1 space-y-3 overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-slate-200 text-slate-950 font-medium"
                    : "border border-white/10 bg-slate-900/75 text-slate-100"
                }`}
              >
                {m.content}
              </div>
              {m.action && (
                <div className="mt-2">
                  <GlassButton
                    size="sm"
                    variant="primary"
                    onClick={() => handleConfirmAction(m.action!)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {m.action.label}
                  </GlassButton>
                </div>
              )}
              {m.providerUsed && m.role === "assistant" && (
                <span className="mt-1 text-[10px] text-slate-500">{m.providerUsed}</span>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2 w-2 rounded-full bg-slate-300 animate-ping" />
              Jarvis is reasoning...
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendMessage(p, "text")}
              className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          className="mt-3 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input, "text");
          }}
        >
          <GlassInput
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Ask anything or say "Open Smart Khata"...'
            aria-label="Message Jarvis"
          />
          <GlassButton
            type="submit"
            variant="primary"
            disabled={loading || !input.trim()}
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </GlassButton>
        </form>
      </GlassCard>
    </div>
  );
}

export default JarvisPanel;
