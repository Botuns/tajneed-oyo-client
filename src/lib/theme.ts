// Shared by the root layout (a server component) and ThemeProvider, so it must
// not live in a "use client" module.

export type Theme = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "tajneed-theme";

/**
 * Runs in <head> before first paint so the page never flashes the wrong theme.
 * Mirrors ThemeProvider: "light" | "dark" from localStorage, else the OS setting.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})()`;
