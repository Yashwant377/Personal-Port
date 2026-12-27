// Converts the CMS theme settings into CSS custom properties used across the site.
import type { Theme } from "@/types";

const RADIUS: Record<Theme["radius"], string> = { none: "0px", sm: "8px", md: "12px", lg: "18px", xl: "28px" };
const FONTS: Record<Theme["font"], { body: string; head: string }> = {
  sans: {
    body: "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    head: "'Plus Jakarta Sans', Inter, ui-sans-serif, system-ui, sans-serif",
  },
  serif: {
    body: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    head: "'Iowan Old Style', Georgia, 'Times New Roman', serif",
  },
  mono: {
    body: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    head: "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
  },
};
const SPACING: Record<Theme["spacing"], string> = { compact: "4rem", comfortable: "6rem", spacious: "8rem" };

/** Returns "r, g, b" for a hex colour (used for rgba() in CSS). Falls back to cyan. */
export function hexToRgb(hex: string): string {
  const m = /^#?([a-f\d]{3}|[a-f\d]{6})$/i.exec(hex.trim());
  if (!m) return "34, 211, 238";
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

const SAFE_COLOR = /^#[0-9a-fA-F]{6}$/;
const safe = (c: string, fallback: string) => (SAFE_COLOR.test(c) ? c : fallback);

export function themeVars(theme: Theme, mode: "dark" | "light"): Record<string, string> {
  const dark = mode === "dark";
  const bg = safe(dark ? theme.bgDark : theme.bgLight, dark ? "#05070f" : "#f5f8fc");
  const primary = safe(theme.primaryColor, "#3b82f6");
  const secondary = safe(theme.secondaryColor, "#8b5cf6");
  const accent = !dark && theme.accentColor === "#22d3ee" ? "#0068ad" : safe(theme.accentColor, "#22d3ee");
  const fonts = FONTS[theme.font] ?? FONTS.sans;
  const cardBg =
    theme.cardStyle === "solid"
      ? dark ? "#0d1426" : "#ffffff"
      : theme.cardStyle === "outline"
        ? "transparent"
        : dark ? "rgba(255,255,255,0.035)" : "rgba(255,255,255,0.72)";
  return {
    "--bg": bg,
    "--fg": dark ? "#f3f6ff" : "#0f172a",
    "--muted": dark ? "#a3b0c9" : "#475569",
    "--line": dark ? "rgba(148,163,184,0.16)" : "rgba(15,23,42,0.11)",
    "--surface": dark ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.7)",
    "--primary": primary,
    "--secondary": secondary,
    "--accent": accent,
    "--primary-rgb": hexToRgb(primary),
    "--secondary-rgb": hexToRgb(secondary),
    "--accent-rgb": hexToRgb(accent),
    "--radius": RADIUS[theme.radius] ?? "18px",
    "--card-radius": RADIUS[theme.radius] ?? "18px",
    "--btn-radius": theme.buttonStyle === "pill" ? "9999px" : theme.buttonStyle === "square" ? "0px" : (RADIUS[theme.radius] ?? "18px"),
    "--card-bg": cardBg,
    "--card-blur": theme.cardStyle === "glass" ? "blur(18px)" : "none",
    "--card-border": theme.cardStyle === "outline" ? "1px solid var(--line)" : "1px solid var(--line)",
    "--font-body": fonts.body,
    "--font-head": fonts.head,
    "--section-y": SPACING[theme.spacing] ?? "6rem",
    "--color-scheme": dark ? "dark" : "light",
  };
}

export function applyTheme(theme: Theme, mode: "dark" | "light") {
  const root = document.documentElement;
  const vars = themeVars(theme, mode);
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.style.fontSize = `${16 * (theme.fontScale || 1)}px`;
  root.dataset.mode = mode;
  root.dataset.font = theme.font;
  root.style.colorScheme = mode;
  document.body.style.background = vars["--bg"];
}
