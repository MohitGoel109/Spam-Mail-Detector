"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { THEMES, THEME_ORDER, type ThemeId, type Mode } from "@/lib/theme/themes";
import { playThemeSwitchSound } from "@/lib/sound";

interface ThemeContextValue {
  themeId: ThemeId;
  mode: Mode;
  setThemeId: (id: ThemeId) => void;
  setMode: (m: Mode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY_THEME = "spamshield-theme";
const STORAGE_KEY_MODE = "spamshield-mode";

function applyTheme(themeId: ThemeId, mode: Mode) {
  const def = THEMES[themeId];
  const tokens = def[mode];
  const root = document.documentElement;
  root.setAttribute("data-theme", themeId);
  root.setAttribute("data-mode", mode);
  Object.entries(tokens).forEach(([key, value]) => {
    // camelCase -> kebab-case: primarySoft -> primary-soft
    const cssVar = "--color-" + key.replace(/([A-Z])/g, "-$1").toLowerCase();
    root.style.setProperty(cssVar, value);
  });
  root.style.setProperty("--font-display", def.displayFont);
  root.style.setProperty("--font-body", def.bodyFont);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>("thunder");
  const [mode, setModeState] = useState<Mode>("dark");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const storedTheme = localStorage.getItem(STORAGE_KEY_THEME) as ThemeId | null;
    const storedMode = localStorage.getItem(STORAGE_KEY_MODE) as Mode | null;
    const initialTheme = storedTheme && THEME_ORDER.includes(storedTheme) ? storedTheme : "thunder";
    const initialMode = storedMode === "light" || storedMode === "dark" ? storedMode : "dark";
    setThemeIdState(initialTheme);
    setModeState(initialMode);
    applyTheme(initialTheme, initialMode);
    setHydrated(true);
  }, []);

  const setThemeId = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    localStorage.setItem(STORAGE_KEY_THEME, id);
    applyTheme(id, mode);
    window.dispatchEvent(new CustomEvent("theme-switch", { detail: { themeId: id } }));
    playThemeSwitchSound(id);
  }, [mode]);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    localStorage.setItem(STORAGE_KEY_MODE, m);
    applyTheme(themeId, m);
  }, [themeId]);

  return (
    <ThemeContext.Provider value={{ themeId, mode, setThemeId, setMode }}>
      <div style={{ visibility: hydrated ? "visible" : "hidden" }}>{children}</div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
