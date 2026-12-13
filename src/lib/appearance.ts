export type BgPalette = "obsidian" | "midnight" | "graphite" | "slate" | "daylight";
export type AccentTheme = "silver" | "steel-blue" | "ice" | "platinum" | "amber" | "emerald";
export type FontChoice = "dm-sans" | "inter" | "jakarta" | "mono-tech";
export type SidebarStyle = "smoked" | "minimal" | "bordered" | "floating";
export type CardStyle = "smoked-glass" | "deep-matte" | "reflective" | "clean";
export type ThemeMode = "dark" | "light";
export type DashboardDensity = "comfortable" | "compact";
export type LandingAppearance = "aurora" | "minimal-dark" | "cinematic";

export interface AppearanceSettings {
  theme: ThemeMode;
  bgPalette: BgPalette;
  accent: AccentTheme;
  font: FontChoice;
  sidebarStyle: SidebarStyle;
  cardStyle: CardStyle;
  glassOpacity: number; // 0.45 to 0.88
  blurIntensity: number; // 8 to 28
  borderOpacity: number; // 0.06 to 0.24
  density: DashboardDensity;
  landingAppearance: LandingAppearance;
}

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: "dark",
  bgPalette: "obsidian",
  accent: "silver",
  font: "jakarta",
  sidebarStyle: "smoked",
  cardStyle: "smoked-glass",
  glassOpacity: 0.48,
  blurIntensity: 22,
  borderOpacity: 0.11,
  density: "comfortable",
  landingAppearance: "aurora",
};

const BG_MAP: Record<BgPalette, { dark: string; light: string }> = {
  obsidian: { dark: "#050608", light: "#eef1f5" },
  midnight: { dark: "#06080d", light: "#e9eff7" },
  graphite: { dark: "#0a0b0e", light: "#f2f3f5" },
  slate: { dark: "#0c0f14", light: "#edf2f7" },
  daylight: { dark: "#0e1015", light: "#f6f7f9" },
};

const ACCENT_MAP: Record<AccentTheme, { primary: string; glow: string }> = {
  silver: { primary: "#d5dce6", glow: "rgba(213, 220, 230, 0.22)" },
  "steel-blue": { primary: "#8fb0d6", glow: "rgba(143, 176, 214, 0.24)" },
  ice: { primary: "#c4d9ec", glow: "rgba(196, 217, 236, 0.24)" },
  platinum: { primary: "#e5e7eb", glow: "rgba(229, 231, 235, 0.20)" },
  amber: { primary: "#d6b57c", glow: "rgba(214, 181, 124, 0.22)" },
  emerald: { primary: "#7eb89f", glow: "rgba(126, 184, 159, 0.22)" },
};

const FONT_MAP: Record<FontChoice, string> = {
  "dm-sans": '"DM Sans Variable", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  inter: '"Space Grotesk", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
  jakarta: '"Plus Jakarta Sans", "DM Sans Variable", ui-sans-serif, system-ui, sans-serif',
  "mono-tech": '"DM Mono", ui-monospace, SFMono-Regular, monospace',
};

export function sanitizeAppearance(raw: unknown): AppearanceSettings {
  if (!raw || typeof raw !== "object") return DEFAULT_APPEARANCE;
  const r = raw as Partial<AppearanceSettings>;
  const clamp = (n: number, min: number, max: number, fallback: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;

  return {
    theme: r.theme === "light" ? "light" : "dark",
    bgPalette: r.bgPalette && r.bgPalette in BG_MAP ? r.bgPalette : DEFAULT_APPEARANCE.bgPalette,
    accent: r.accent && r.accent in ACCENT_MAP ? r.accent : DEFAULT_APPEARANCE.accent,
    font: r.font && r.font in FONT_MAP ? r.font : DEFAULT_APPEARANCE.font,
    sidebarStyle:
      r.sidebarStyle && ["smoked", "minimal", "bordered", "floating"].includes(r.sidebarStyle)
        ? r.sidebarStyle
        : DEFAULT_APPEARANCE.sidebarStyle,
    cardStyle:
      r.cardStyle && ["smoked-glass", "deep-matte", "reflective", "clean"].includes(r.cardStyle)
        ? r.cardStyle
        : DEFAULT_APPEARANCE.cardStyle,
    glassOpacity: clamp(r.glassOpacity ?? DEFAULT_APPEARANCE.glassOpacity, 0.35, 0.88, DEFAULT_APPEARANCE.glassOpacity),
    blurIntensity: clamp(r.blurIntensity ?? DEFAULT_APPEARANCE.blurIntensity, 8, 28, 18),
    borderOpacity: clamp(r.borderOpacity ?? DEFAULT_APPEARANCE.borderOpacity, 0.06, 0.24, 0.12),
    density: r.density === "compact" ? "compact" : "comfortable",
    landingAppearance:
      r.landingAppearance && ["aurora", "minimal-dark", "cinematic"].includes(r.landingAppearance)
        ? r.landingAppearance
        : DEFAULT_APPEARANCE.landingAppearance,
  };
}

export function appearanceToCssVars(settings: AppearanceSettings): Record<string, string> {
  const isLight = settings.theme === "light";
  const bg = BG_MAP[settings.bgPalette]?.[settings.theme] ?? "#07080b";
  const acc = ACCENT_MAP[settings.accent] ?? ACCENT_MAP.silver;

  return {
    "--nb-bg": bg,
    "--nb-fg": isLight ? "#0e1218" : "#eef2f7",
    "--nb-muted": isLight ? "#4b5563" : "#949eab",
    "--nb-accent": acc.primary,
    "--nb-accent-glow": acc.glow,
    "--nb-glass-bg": isLight
      ? `rgba(255, 255, 255, ${Math.min(0.86, settings.glassOpacity + 0.12)})`
      : `rgba(11, 13, 17, ${settings.glassOpacity})`,
    "--nb-glass-elevated": isLight
      ? `rgba(255, 255, 255, ${Math.min(0.94, settings.glassOpacity + 0.2)})`
      : `rgba(16, 19, 25, ${Math.min(0.88, settings.glassOpacity + 0.10)})`,
    "--nb-glass-border": isLight
      ? `rgba(15, 23, 42, ${settings.borderOpacity})`
      : `rgba(255, 255, 255, ${settings.borderOpacity})`,
    "--nb-glass-blur": `${settings.blurIntensity}px`,
    "--nb-font": FONT_MAP[settings.font] ?? FONT_MAP.jakarta,
  };
}
