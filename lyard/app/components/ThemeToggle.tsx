"use client";

import { setTheme, useTheme } from "@/lib/theme";

const MOON = "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z";
const SUN =
  "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-14v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4";

/**
 * Sun/moon button that switches the whole site between light and dark.
 * `variant="row"` is the labelled version used in the ☰ menu.
 */
export default function ThemeToggle({ variant = "icon", className = "" }: { variant?: "icon" | "row"; className?: string }) {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;

  const icon = (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
      <path d={theme === "dark" ? SUN : MOON} />
    </svg>
  );

  if (variant === "row") {
    return (
      <button type="button" onClick={() => setTheme(next)} className={`flex w-full items-center justify-between ${className}`}>
        <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
        {icon}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center transition-colors hover:text-yellow-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 ${className}`}
    >
      {icon}
    </button>
  );
}
