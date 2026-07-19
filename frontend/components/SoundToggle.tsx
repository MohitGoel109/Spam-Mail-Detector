"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isSoundEnabled, setSoundEnabled } from "@/lib/sound";

export default function SoundToggle() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(isSoundEnabled());
  }, []);

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    setSoundEnabled(next);
  }

  return (
    <button
      onClick={toggle}
      aria-label={enabled ? "Mute sound effects" : "Enable sound effects"}
      className="power-btn p-2 rounded-md"
      style={{ border: "1px solid var(--color-border)", color: "var(--color-text-muted)" }}
      title={enabled ? "Sound effects on" : "Sound effects off"}
    >
      {enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
    </button>
  );
}
