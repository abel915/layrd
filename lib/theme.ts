"use client";

// Light / dark theme for the whole site (shop, wholesale portal and admin).
// <html data-theme="..."> is set before the first paint by THEME_INIT_SCRIPT in
// app/layout.tsx; these helpers read and change it. With no saved choice the site
// follows the computer's or phone's own setting.
import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

export const THEME_KEY = "layrd-theme";
const OLD_ADMIN_KEY = "layrd-admin-theme"; // the admin portal's earlier setting

/** Runs in <head> before the page paints, so there's no flash of the wrong theme. */
export const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("${THEME_KEY}")||localStorage.getItem("${OLD_ADMIN_KEY}");var t=s==="dark"||s==="light"?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="light";}})();`;

const listeners = new Set<() => void>();

function current(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage blocked: the choice lasts until the page is closed */
  }
  listeners.forEach((l) => l());
}

/** The current theme; re-renders when it changes (also from another tab). */
export function useTheme(): Theme {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      const onStorage = (e: StorageEvent) => {
        if (e.key === THEME_KEY && (e.newValue === "dark" || e.newValue === "light")) {
          document.documentElement.dataset.theme = e.newValue;
          listener();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    current,
    () => "light"
  );
}
