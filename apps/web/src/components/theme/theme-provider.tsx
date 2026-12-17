"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";
export type Palette = "neural" | "ember" | "indigo" | "jade" | "slate";

type ThemeContextValue = {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
  palette: Palette;
  setPalette: (palette: Palette) => void;
};

const STORAGE_KEY = "pb-theme";
const PALETTE_KEY = "nf-palette";

export const palettes: {
  value: Palette;
  label: string;
  swatch: string;
}[] = [
  { value: "neural", label: "Neural", swatch: "oklch(0.8 0.15 195)" },
  { value: "ember", label: "Ember", swatch: "oklch(0.8 0.13 78)" },
  { value: "indigo", label: "Indigo", swatch: "oklch(0.72 0.15 272)" },
  { value: "jade", label: "Jade", swatch: "oklch(0.82 0.13 172)" },
  { value: "slate", label: "Slate", swatch: "oklch(0.6 0.03 255)" },
];

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolve(theme: Theme): ResolvedTheme {
  if (theme === "system") {
    return typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return theme;
}

function applyTheme(theme: Theme): ResolvedTheme {
  const resolved = resolve(theme);
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
  return resolved;
}

function applyPalette(palette: Palette) {
  document.documentElement.dataset.palette = palette;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("dark");
  const [palette, setPaletteState] = useState<Palette>("neural");

  // Sync React state with what the no-flash head script already applied.
  useEffect(() => {
    const stored = (localStorage.getItem(STORAGE_KEY) as Theme | null) ?? "dark";
    setThemeState(stored);
    setResolvedTheme(applyTheme(stored));

    const storedPalette = localStorage.getItem(PALETTE_KEY) as Palette | null;
    if (storedPalette) {
      setPaletteState(storedPalette);
      applyPalette(storedPalette);
    }
  }, []);

  // Follow the OS preference while in "system" mode.
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    function onChange() {
      if (theme === "system") setResolvedTheme(applyTheme("system"));
    }
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage failures (private mode)
    }
    setThemeState(next);
    setResolvedTheme(applyTheme(next));
  }, []);

  const setPalette = useCallback((next: Palette) => {
    try {
      localStorage.setItem(PALETTE_KEY, next);
    } catch {
      // ignore storage failures (private mode)
    }
    setPaletteState(next);
    applyPalette(next);
  }, []);

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedTheme, setTheme, palette, setPalette }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}

// Runs before paint to avoid a flash of the wrong theme/palette.
export const themeScript = `(function(){try{var t=localStorage.getItem("${STORAGE_KEY}")||"dark";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";var p=localStorage.getItem("${PALETTE_KEY}");if(p)r.dataset.palette=p;}catch(e){document.documentElement.classList.add("dark");}})();`;
