"use client";

import { useEffect, useRef, useState } from "react";
import { Music } from "lucide-react";
import { musicEngine, isMusicEnabled, setMusicEnabled } from "@/lib/music";
import { useTheme } from "@/contexts/ThemeContext";

export default function MusicPlayer() {
  const { themeId } = useTheme();
  const [enabled, setEnabled] = useState(false);
  const [volume, setVolume] = useState(0.3);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEnabled(isMusicEnabled());
    setVolume(musicEngine.getVolume());
  }, []);

  useEffect(() => {
    musicEngine.setTheme(themeId);
  }, [themeId]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function toggleEnabled() {
    const next = !enabled;
    setEnabled(next);
    setMusicEnabled(next);
    if (next) {
      musicEngine.play();
    } else {
      musicEngine.stop();
    }
  }

  function handleVolumeChange(v: number) {
    setVolume(v);
    musicEngine.setVolume(v);
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Music settings"
        className="power-btn p-2 rounded-md"
        style={{ border: "1px solid var(--color-border)", color: enabled ? "var(--color-primary)" : "var(--color-text-muted)" }}
        title="Background music"
      >
        {enabled ? <Music size={16} /> : <Music size={16} className="opacity-50" />}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-56 rounded-lg p-4 z-50"
          style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", boxShadow: "0 0 24px rgba(0,0,0,0.4)" }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "var(--color-text-muted)" }}>
              Ambient Music
            </span>
            <button
              onClick={toggleEnabled}
              className="text-xs px-2 py-1 rounded font-semibold"
              style={{
                background: enabled ? "var(--color-primary)" : "var(--color-surface-alt)",
                color: enabled ? "var(--color-bg)" : "var(--color-text-muted)",
              }}
            >
              {enabled ? "ON" : "OFF"}
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="w-full"
            disabled={!enabled}
          />
          <p className="text-xs mt-2" style={{ color: "var(--color-text-muted)" }}>
            Changes per theme automatically.
          </p>
        </div>
      )}
    </div>
  );
}
