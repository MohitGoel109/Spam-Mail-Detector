"use client";

import { useEffect, useState } from "react";

const SEEN_KEY = "spamshield-tour-seen";

interface Step {
  anchor: string; // matches a data-tour attribute
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    anchor: "analyze",
    title: "Start Here",
    body: "Paste or upload an email here to scan it for spam and phishing signals.",
  },
  {
    anchor: "dashboard",
    title: "Track Your Stats",
    body: "See your scan history, rank, and achievements as you go.",
  },
  {
    anchor: "theme-switcher",
    title: "Pick Your Power Type",
    body: "7 themes, each with its own colors, fonts, and background effects. Try them all.",
  },
];

interface Position {
  top: number;
  left: number;
}

export default function OnboardingTour() {
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [position, setPosition] = useState<Position | null>(null);

  useEffect(() => {
    const seen = localStorage.getItem(SEEN_KEY);
    if (!seen) {
      // Small delay so the page has fully rendered before we measure anchors.
      const t = setTimeout(() => setStepIndex(0), 800);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    if (stepIndex === null) return;
    const step = STEPS[stepIndex];
    const el = document.querySelector(`[data-tour="${step.anchor}"]`) as HTMLElement | null;
    if (!el) {
      // Anchor not visible (e.g. mobile, nav collapsed) — skip this step.
      handleNext();
      return;
    }
    const rect = el.getBoundingClientRect();
    setPosition({ top: rect.bottom + 10, left: Math.max(12, rect.left - 40) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex]);

  function handleNext() {
    if (stepIndex === null) return;
    if (stepIndex + 1 >= STEPS.length) {
      finish();
    } else {
      setStepIndex(stepIndex + 1);
    }
  }

  function finish() {
    localStorage.setItem(SEEN_KEY, "true");
    setStepIndex(null);
    setPosition(null);
  }

  if (stepIndex === null || !position) return null;
  const step = STEPS[stepIndex];

  return (
    <>
      <div
        className="fixed inset-0 z-[250]"
        style={{ background: "rgba(0,0,0,0.35)" }}
        onClick={finish}
      />
      <div
        className="fixed z-[251] w-64 rounded-lg p-4"
        style={{
          top: position.top,
          left: position.left,
          background: "var(--color-surface)",
          border: "1px solid var(--color-primary)",
          boxShadow: "0 0 30px color-mix(in srgb, var(--color-primary) 30%, transparent)",
        }}
      >
        <p className="font-display text-lg mb-1" style={{ color: "var(--color-primary)" }}>
          {step.title}
        </p>
        <p className="text-sm mb-3" style={{ color: "var(--color-text-muted)" }}>
          {step.body}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            {stepIndex + 1} / {STEPS.length}
          </span>
          <div className="flex gap-2">
            <button
              onClick={finish}
              className="text-xs px-2 py-1 rounded"
              style={{ color: "var(--color-text-muted)" }}
            >
              Skip
            </button>
            <button
              onClick={handleNext}
              className="power-btn text-xs px-3 py-1.5 rounded-md font-semibold"
              style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
            >
              {stepIndex + 1 >= STEPS.length ? "Done" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
