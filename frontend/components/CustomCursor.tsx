"use client";

import { useEffect } from "react";
import { useTheme } from "@/contexts/ThemeContext";
import { THEMES } from "@/lib/theme/themes";

/** Builds a tiny 24x24 SVG cursor shape matching each theme's motif,
 * colored with that theme's swatch. Returned as a data URI usable directly
 * in a CSS `cursor` value. */
function buildCursorSvg(themeId: string, color: string): string {
  const shapes: Record<string, string> = {
    inferno: `<circle cx="12" cy="12" r="3" fill="${color}"/><line x1="12" y1="2" x2="12" y2="8" stroke="${color}" stroke-width="2"/><line x1="12" y1="16" x2="12" y2="22" stroke="${color}" stroke-width="2"/><line x1="2" y1="12" x2="8" y2="12" stroke="${color}" stroke-width="2"/><line x1="16" y1="12" x2="22" y2="12" stroke="${color}" stroke-width="2"/>`,
    thunder: `<polygon points="13,1 4,14 11,14 9,23 20,9 13,9" fill="${color}"/>`,
    abyss: `<polygon points="12,2 20,12 12,22 4,12" fill="${color}" opacity="0.85"/>`,
    verdant: `<path d="M12 2 C18 6 20 14 12 22 C4 14 6 6 12 2 Z" fill="${color}"/>`,
    frost: `<line x1="12" y1="1" x2="12" y2="23" stroke="${color}" stroke-width="2"/><line x1="1" y1="12" x2="23" y2="12" stroke="${color}" stroke-width="2"/><line x1="4" y1="4" x2="20" y2="20" stroke="${color}" stroke-width="1.5"/><line x1="20" y1="4" x2="4" y2="20" stroke="${color}" stroke-width="1.5"/>`,
    radiant: `<polygon points="12,1 15,9 23,9 16,14 19,22 12,17 5,22 8,14 1,9 9,9" fill="${color}"/>`,
    sakura: `<path d="M12 2 C16 2 16 8 12 12 C8 8 8 2 12 2 Z M22 12 C22 16 16 16 12 12 C16 8 22 8 22 12 Z M12 22 C8 22 8 16 12 12 C16 16 16 22 12 22 Z M2 12 C2 8 8 8 12 12 C8 16 2 16 2 12 Z" fill="${color}"/>`,
  };

  const shape = shapes[themeId] ?? shapes.inferno;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">${shape}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export default function CustomCursor() {
  const { themeId, mode } = useTheme();

  useEffect(() => {
    // Skip on touch devices, cursors are meaningless there.
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const def = THEMES[themeId];
    const color = def[mode].primary;
    const dataUri = buildCursorSvg(themeId, color);
    document.body.style.cursor = `url("${dataUri}") 12 12, auto`;

    return () => {
      document.body.style.cursor = "";
    };
  }, [themeId, mode]);

  return null;
}
