/**
 * Application color theme definitions.
 *
 * The default theme (`sky`) is taken directly from the homepage's second section
 * (`HealthPathSection`, #health-path) and third section (`OurApproachSection`, #approach):
 * crisp white canvas, sky-blue accents, deep slate ink, ice-blue soft surfaces, and
 * misty borders. ThemeContext applies these tokens as CSS variables on <html>, so any
 * component using `bg-theme-*` / `text-theme-*` / `var(--theme-*)` follows the active theme.
 */

export const THEME_NAMES = ["sky", "teal", "ocean", "lavender"] as const;

export type ThemeName = (typeof THEME_NAMES)[number];

export type ThemeTokens = {
  bg: string;
  surface: string;
  surfaceSoft: string;
  surfaceMuted: string;
  surfaceTint: string;
  primary: string;
  primaryHover: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  ink: string;
  body: string;
  muted: string;
  border: string;
  borderStrong: string;
};

export const THEME_CSS_VARS: Record<keyof ThemeTokens, string> = {
  bg: "--theme-bg",
  surface: "--theme-surface",
  surfaceSoft: "--theme-surface-soft",
  surfaceMuted: "--theme-surface-muted",
  surfaceTint: "--theme-surface-tint",
  primary: "--theme-primary",
  primaryHover: "--theme-primary-hover",
  accent: "--theme-accent",
  accentStrong: "--theme-accent-strong",
  accentSoft: "--theme-accent-soft",
  ink: "--theme-ink",
  body: "--theme-body",
  muted: "--theme-muted",
  border: "--theme-border",
  borderStrong: "--theme-border-strong",
};

export const DEFAULT_THEME: ThemeName = "sky";

export const THEME_STORAGE_KEY = "lifecare-theme";

export const THEMES: Record<ThemeName, ThemeTokens> = {
  // Default — palette of Section 2 (Your path to health) and Section 3 (Our Approach)
  sky: {
    bg: "#ffffff",
    surface: "#ffffff",
    surfaceSoft: "#f4f9fc",
    surfaceMuted: "#f5f9fb",
    surfaceTint: "#eff6fa",
    primary: "#75bfe2",
    primaryHover: "#5cb2da",
    accent: "#86c2de",
    accentStrong: "#78bfe0",
    accentSoft: "#b9dff0",
    ink: "#1f242a",
    body: "#4c5a66",
    muted: "#6d7c89",
    border: "#eef4f8",
    borderStrong: "#dce6ed",
  },
  // Lifecare brand teal
  teal: {
    bg: "#ffffff",
    surface: "#ffffff",
    surfaceSoft: "#f0fdfa",
    surfaceMuted: "#f4fcfb",
    surfaceTint: "#e6f8f5",
    primary: "#14b8a6",
    primaryHover: "#0d9488",
    accent: "#2dd4bf",
    accentStrong: "#0d9488",
    accentSoft: "#99f6e4",
    ink: "#102a2e",
    body: "#3f5c61",
    muted: "#5f7a7f",
    border: "#dcf3ef",
    borderStrong: "#b5e5dc",
  },
  // Clinical blue / periwinkle
  ocean: {
    bg: "#ffffff",
    surface: "#ffffff",
    surfaceSoft: "#f2f5fe",
    surfaceMuted: "#f4f6fd",
    surfaceTint: "#e8eefc",
    primary: "#2f6fed",
    primaryHover: "#1f5bd6",
    accent: "#6d9bfa",
    accentStrong: "#2367c7",
    accentSoft: "#bfd2fb",
    ink: "#111c33",
    body: "#43506b",
    muted: "#64708c",
    border: "#e5ecfb",
    borderStrong: "#cbd8f5",
  },
  // Soft lavender care
  lavender: {
    bg: "#ffffff",
    surface: "#ffffff",
    surfaceSoft: "#f7f5fe",
    surfaceMuted: "#f7f6fc",
    surfaceTint: "#efeafd",
    primary: "#8b6cf0",
    primaryHover: "#7654e0",
    accent: "#b39af8",
    accentStrong: "#7c5ce0",
    accentSoft: "#d8ccfc",
    ink: "#221b38",
    body: "#4f4766",
    muted: "#746c8c",
    border: "#eee9fb",
    borderStrong: "#dcd2f6",
  },
};

export const THEME_META: Record<ThemeName, { label: string; description: string }> = {
  sky: {
    label: "Sky Care",
    description: "Default theme from the Path to Health and Our Approach sections.",
  },
  teal: {
    label: "Lifecare Teal",
    description: "Signature teal brand palette with fresh mint surfaces.",
  },
  ocean: {
    label: "Clinical Blue",
    description: "Crisp periwinkle and clinical blue accents.",
  },
  lavender: {
    label: "Lavender Care",
    description: "Calm violet accents with soft lilac surfaces.",
  },
};

export const THEME_LIST: ReadonlyArray<{
  name: ThemeName;
  label: string;
  description: string;
  tokens: ThemeTokens;
}> = THEME_NAMES.map((name) => ({
  name,
  label: THEME_META[name].label,
  description: THEME_META[name].description,
  tokens: THEMES[name],
}));

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === "string" && (THEME_NAMES as readonly string[]).includes(value);
}

/** Applies a theme's CSS custom properties and `data-theme` attribute to a root element. */
export function applyThemeToElement(element: HTMLElement, theme: ThemeName): void {
  const tokens = THEMES[theme] ?? THEMES[DEFAULT_THEME];
  element.setAttribute("data-theme", theme);
  for (const key of Object.keys(THEME_CSS_VARS) as Array<keyof ThemeTokens>) {
    element.style.setProperty(THEME_CSS_VARS[key], tokens[key]);
  }
}

/**
 * Deterministic inline bootstrap script run before first paint so a persisted theme
 * applies immediately without a color flash or hydration mismatch.
 */
export function getThemeBootstrapScript(): string {
  const themesJson = JSON.stringify(THEMES).replace(/</g, "\\u003c");
  const varsJson = JSON.stringify(THEME_CSS_VARS);
  const storageKeyJson = JSON.stringify(THEME_STORAGE_KEY);
  const defaultJson = JSON.stringify(DEFAULT_THEME);
  return [
    "(function(){",
    `var themes=${themesJson},vars=${varsJson};`,
    "function apply(el,name){",
    "var tokens=themes[name];",
    'el.setAttribute("data-theme",name);',
    "for(var key in vars){",
    "if(Object.prototype.hasOwnProperty.call(vars,key)){el.style.setProperty(vars[key],tokens[key]);}",
    "}",
    "}",
    "try{",
    `var saved=window.localStorage.getItem(${storageKeyJson});`,
    `var name=saved&&Object.prototype.hasOwnProperty.call(themes,saved)?saved:${defaultJson};`,
    "apply(document.documentElement,name);",
    `}catch(e){apply(document.documentElement,${defaultJson});}`,
    "})();",
  ].join("");
}
