"use client";

import * as React from "react";

import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

export type { Theme };

interface ThemeContextValue {
  /** What the user picked. */
  theme: Theme;
  /** What is on screen ("system" resolved against the OS setting). */
  resolvedTheme: "light" | "dark";
  setTheme: (theme: Theme) => void;
}

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

const DARK_QUERY = "(prefers-color-scheme: dark)";

// --- stored choice (localStorage) -------------------------------------------

const themeListeners = new Set<() => void>();

function readStoredTheme(): Theme {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function subscribeStoredTheme(onChange: () => void) {
  themeListeners.add(onChange);
  // Keep other tabs in step.
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    themeListeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

// --- OS setting ---------------------------------------------------------------

function subscribeSystemTheme(onChange: () => void) {
  const mql = window.matchMedia(DARK_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function systemPrefersDark() {
  return window.matchMedia(DARK_QUERY).matches;
}

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  if (root.classList.contains("dark") === dark) return;

  // Switch without every transition-colors element animating at once.
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.appendChild(style);

  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";

  // Force a style flush before re-enabling transitions.
  void window.getComputedStyle(document.body).opacity;
  requestAnimationFrame(() => style.remove());
}

/**
 * Light / dark / system theme, persisted in localStorage. The initial class is
 * set by `themeInitScript` in the root layout's <head> (no flash); this keeps
 * <html> in sync afterwards.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = React.useSyncExternalStore(
    subscribeStoredTheme,
    readStoredTheme,
    () => "system" as Theme,
  );
  const systemDark = React.useSyncExternalStore(
    subscribeSystemTheme,
    systemPrefersDark,
    () => false,
  );
  const resolvedTheme =
    theme === "system" ? (systemDark ? "dark" : "light") : theme;

  React.useEffect(() => {
    // Read the live values rather than the render values: during hydration the
    // render still sees the server snapshot ("system"/light), and applying that
    // would undo the <head> script for a frame.
    const stored = readStoredTheme();
    applyTheme(
      stored === "dark" || (stored === "system" && systemPrefersDark()),
    );
  }, [theme, systemDark]);

  const setTheme = React.useCallback((next: Theme) => {
    try {
      if (next === "system") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage unavailable (private mode): the choice lasts for this page only.
    }
    themeListeners.forEach((listener) => listener());
    applyTheme(next === "dark" || (next === "system" && systemPrefersDark()));
  }, []);

  const value = React.useMemo(
    () => ({ theme, resolvedTheme, setTheme }),
    [theme, resolvedTheme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
