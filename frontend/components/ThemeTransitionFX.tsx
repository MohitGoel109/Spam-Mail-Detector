"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "@/contexts/ThemeContext";
import type { ThemeId } from "@/lib/theme/themes";

interface Petal {
  id: number;
  bx: number;
  by: number;
  delay: number;
}

interface ActiveFX {
  themeId: ThemeId;
  key: number;
}

const FX_DURATION_MS = 1100;
const AUTO_REPLAY_INTERVAL_MS = 20000;

export default function ThemeTransitionFX() {
  const { themeId } = useTheme();
  const pathname = usePathname();
  const isFirstPath = useRef(true);
  const [active, setActive] = useState<ActiveFX | null>(null);
  const themeIdRef = useRef(themeId);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    themeIdRef.current = themeId;
  }, [themeId]);

  function trigger(id: ThemeId) {
    setActive({ themeId: id, key: Date.now() });
    restartAutoReplay();
  }

  function restartAutoReplay() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setActive({ themeId: themeIdRef.current, key: Date.now() });
    }, AUTO_REPLAY_INTERVAL_MS);
  }

  // 0) Periodic ambient replay of the current theme's effect, every 20s.
  //    Resets whenever a manual trigger (switch or nav) happens, so it
  //    doesn't fire right on top of one of those.
  useEffect(() => {
    restartAutoReplay();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1) Explicit power-type switch (Navbar theme picker) — uses the newly chosen theme.
  useEffect(() => {
    function handler(e: Event) {
      const detail = (e as CustomEvent<{ themeId: ThemeId }>).detail;
      if (!detail) return;
      trigger(detail.themeId);
    }
    window.addEventListener("theme-switch", handler as EventListener);
    return () => window.removeEventListener("theme-switch", handler as EventListener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Page navigation — replays the *currently active* theme's effect.
  //    Skips the very first render so it doesn't fire on initial page load.
  useEffect(() => {
    if (isFirstPath.current) {
      isFirstPath.current = false;
      return;
    }
    trigger(themeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => setActive(null), FX_DURATION_MS);
    return () => clearTimeout(t);
  }, [active]);

  if (!active) return null;

  const petals: Petal[] =
    active.themeId === "sakura"
      ? Array.from({ length: 16 }, (_, i) => {
          const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
          const distance = 200 + Math.random() * 250;
          return {
            id: i,
            bx: Math.cos(angle) * distance,
            by: Math.sin(angle) * distance,
            delay: Math.random() * 0.15,
          };
        })
      : [];

  return (
    <div className={`theme-fx-overlay theme-fx-${active.themeId}`} key={active.key} aria-hidden="true">
      <div className="theme-fx-wash" />
      {petals.map((p) => (
        <span
          key={p.id}
          className="theme-fx-petal"
          style={
            {
              "--bx": `${p.bx}px`,
              "--by": `${p.by}px`,
              animationDelay: `${p.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
