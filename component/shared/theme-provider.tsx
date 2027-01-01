"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  applyThemeToElement,
  DEFAULT_THEME,
  isThemeName,
  THEME_LIST,
  THEMES,
  THEME_NAMES,
  THEME_STORAGE_KEY,
  type ThemeName,
  type ThemeTokens,
} from "@/lib/theme/themes";

export type ThemeContextValue = {
  /** Active theme identifier (e.g. `"sky"`). */
  theme: ThemeName;
  /** Token map for the active theme. */
  tokens: ThemeTokens;
  /** All available themes with labels and swatch tokens. */
  themes: typeof THEME_LIST;
  /** Swap to a specific theme by name and persist it. */
  setTheme: (theme: ThemeName) => void;
  /** Cycle to the next theme in the list. */
  cycleTheme: () => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

const listeners = new Set<() => void>();
let currentTheme: ThemeName | null = null;

function resolveInitialClientTheme(): ThemeName {
  if (typeof document !== "undefined") {
    const fromDom = document.documentElement.getAttribute("data-theme");
    if (isThemeName(fromDom)) return fromDom;
  }
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeName(saved)) return saved;
  } catch {
    // Storage unavailable — fall back to the default theme.
  }
  return DEFAULT_THEME;
}

function getThemeSnapshot(): ThemeName {
  if (currentTheme === null) {
    currentTheme = resolveInitialClientTheme();
  }
  return currentTheme;
}

function getServerThemeSnapshot(): ThemeName {
  return DEFAULT_THEME;
}

function setCurrentTheme(next: ThemeName, persist: boolean) {
  if (!isThemeName(next)) return;
  currentTheme = next;
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage unavailable (private mode / blocked) — theme still applies for the session.
    }
  }
  applyThemeToElement(document.documentElement, next);
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    const next = isThemeName(event.newValue) ? event.newValue : DEFAULT_THEME;
    setCurrentTheme(next, false);
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getThemeSnapshot, getServerThemeSnapshot);

  const setTheme = useCallback((next: ThemeName) => {
    setCurrentTheme(next, true);
  }, []);

  const cycleTheme = useCallback(() => {
    const currentIndex = THEME_NAMES.indexOf(theme);
    const next = THEME_NAMES[(currentIndex + 1) % THEME_NAMES.length];
    setTheme(next);
  }, [theme, setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      tokens: THEMES[theme],
      themes: THEME_LIST,
      setTheme,
      cycleTheme,
    }),
    [theme, setTheme, cycleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside a ThemeProvider");
  }
  return context;
}
