"use client";

import { useState, useRef, useEffect } from "react";
import { Zap, Sun, Moon } from "lucide-react";
import { THEMES, THEME_ORDER } from "@/lib/theme/themes";
import { useTheme } from "@/contexts/ThemeContext";

export default function ThemeSwitcher() {
  const { themeId, mode, setThemeId, setMode } = useTheme();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        data-tour="theme-switcher"
        className="power-btn flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-bold uppercase tracking-wide"
        style={{
          background: "var(--color-surface-alt)",
          border: "1px solid var(--color-border)",
          color: "var(--color-primary)",
        }}
      >
        <Zap size={14} strokeWidth={2.5} />
        {THEMES[themeId].label}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-72 rounded-lg p-4 z-50 slash-panel"
          style={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            boxShadow: "0 0 24px rgba(0,0,0,0.4)",
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "var(--color-text-muted)" }}>
              Select Power Type
            </p>
            <div className="flex gap-1">
              <button
                onClick={() => setMode("light")}
                aria-label="Light mode"
                className="p-1.5 rounded transition"
                style={{
                  background: mode === "light" ? "var(--color-primary)" : "transparent",
                  color: mode === "light" ? "var(--color-bg)" : "var(--color-text-muted)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <Sun size={14} />
              </button>
              <button
                onClick={() => setMode("dark")}
                aria-label="Dark mode"
                className="p-1.5 rounded transition"
                style={{
                  background: mode === "dark" ? "var(--color-primary)" : "transparent",
                  color: mode === "dark" ? "var(--color-bg)" : "var(--color-text-muted)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <Moon size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {THEME_ORDER.map((id) => {
              const t = THEMES[id];
              const active = id === themeId;
              return (
                <button
                  key={id}
                  onClick={() => {
                    setThemeId(id);
                  }}
                  className="flex items-center gap-3 px-3 py-2 rounded-md transition text-left"
                  style={{
                    background: active ? "var(--color-surface-alt)" : "transparent",
                    border: active ? `1px solid ${t.swatch}` : "1px solid transparent",
                  }}
                >
                  <span
                    className="w-4 h-4 rounded-full flex-shrink-0"
                    style={{
                      background: t.swatch,
                      boxShadow: active ? `0 0 10px ${t.swatch}` : "none",
                    }}
                  />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold" style={{ color: "var(--color-text)" }}>
                      {t.label}
                    </span>
                    <span className="block text-xs" style={{ color: "var(--color-text-muted)" }}>
                      {t.tagline}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
