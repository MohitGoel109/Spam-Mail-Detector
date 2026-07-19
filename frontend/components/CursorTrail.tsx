"use client";

import { useEffect, useRef } from "react";

const SPAWN_INTERVAL_MS = 45; // throttle spawn rate
const PARTICLE_LIFETIME_MS = 700;

export default function CursorTrail() {
  const lastSpawnRef = useRef(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Skip on touch devices — a cursor trail makes no sense there and
    // touchmove firing constantly would be wasteful.
    if (window.matchMedia("(pointer: coarse)").matches) return;

    function handleMove(e: PointerEvent) {
      const now = performance.now();
      if (now - lastSpawnRef.current < SPAWN_INTERVAL_MS) return;
      lastSpawnRef.current = now;

      const el = document.createElement("span");
      el.className = "cursor-trail-particle";
      el.style.left = `${e.clientX}px`;
      el.style.top = `${e.clientY}px`;
      containerRef.current?.appendChild(el);

      setTimeout(() => el.remove(), PARTICLE_LIFETIME_MS);
    }

    window.addEventListener("pointermove", handleMove);
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  return <div ref={containerRef} className="cursor-trail-layer" aria-hidden="true" />;
}
