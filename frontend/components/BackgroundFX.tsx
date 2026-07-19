"use client";

import { useEffect, useRef, useState } from "react";

interface Particle {
  id: number;
  left: number; // %
  top: number; // % (mainly used by in-place effects like Thunder's flicker)
  delay: number; // s
  duration: number; // s
  scale: number;
}

const PARTICLE_COUNT = 26;
const PARALLAX_FACTOR = 0.15; // fraction of scroll distance the layer shifts
const BOOST_DURATION_MS = 2500;

export default function BackgroundFX() {
  // Start empty on both server and first client render so the initial HTML
  // matches exactly (no hydration mismatch). Random positions are filled in
  // client-side only, after mount.
  const [particles, setParticles] = useState<Particle[] | null>(null);
  const [boosting, setBoosting] = useState(false);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setParticles(
      Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        delay: Math.random() * 2.5,
        duration: 5 + Math.random() * 5,
        scale: 1.2 + Math.random() * 1.3,
      }))
    );
  }, []);

  // Parallax: shift the layer slightly slower than the actual scroll.
  useEffect(() => {
    function handleScroll() {
      if (!layerRef.current) return;
      const offset = window.scrollY * PARALLAX_FACTOR;
      layerRef.current.style.transform = `translateY(${offset}px)`;
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Weather-style intensity boost, triggered from anywhere via a custom
  // event (e.g. right after a "spam" result on the Analyze page).
  useEffect(() => {
    function handleBoost() {
      setBoosting(true);
      const t = setTimeout(() => setBoosting(false), BOOST_DURATION_MS);
      return () => clearTimeout(t);
    }
    window.addEventListener("fx-boost", handleBoost);
    return () => window.removeEventListener("fx-boost", handleBoost);
  }, []);

  if (!particles) return null;

  return (
    <div ref={layerRef} className={`fx-layer ${boosting ? "fx-boost" : ""}`} aria-hidden="true">
      {particles.map((p) => (
        <span
          key={p.id}
          className="fx-particle"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `scale(${p.scale})`,
          }}
        />
      ))}
    </div>
  );
}
