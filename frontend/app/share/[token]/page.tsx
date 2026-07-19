"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getSharedReport } from "@/lib/api";

interface SharedResult {
  id: string;
  prediction: string;
  confidence: number;
  spam_probability: number;
  category: string;
  suspicious_keywords: string[];
  suspicious_urls: string[];
  num_links: number;
  model_version: string;
  top_contributors: { term: string; weight: number; direction: string }[];
  scanned_at: string;
}

const CATEGORY_LABEL: Record<string, string> = {
  safe: "CLEAR",
  suspicious: "CAUTION",
  phishing: "THREAT DETECTED",
  spam: "THREAT DETECTED",
};

const CATEGORY_VAR: Record<string, string> = {
  safe: "var(--color-success)",
  suspicious: "var(--color-warning)",
  phishing: "var(--color-danger)",
  spam: "var(--color-danger)",
};

export default function SharedReportPage() {
  const params = useParams<{ token: string }>();
  const [result, setResult] = useState<SharedResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSharedReport(params.token)
      .then(setResult)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [params.token]);

  if (error) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-24 text-center">
        <p style={{ color: "var(--color-text-muted)" }}>{error}</p>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="max-w-2xl mx-auto px-6 py-24 text-center">
        <p style={{ color: "var(--color-text-muted)" }}>Loading shared report...</p>
      </main>
    );
  }

  const categoryColor = CATEGORY_VAR[result.category] ?? "var(--color-primary)";

  return (
    <main className="max-w-2xl mx-auto px-6 py-16">
      <p className="font-display text-sm tracking-[0.3em] uppercase mb-1" style={{ color: "var(--color-secondary)" }}>
        Shared Scan Result
      </p>
      <h1 className="font-display text-4xl mb-6" style={{ color: "var(--color-text)" }}>
        SPAMSHIELD REPORT
      </h1>

      <div className="glass-card p-6" style={{ borderColor: categoryColor, borderWidth: 1 }}>
        <h2 className="font-display text-3xl mb-4" style={{ color: categoryColor }}>
          {CATEGORY_LABEL[result.category]}
        </h2>

        <div className="mb-4">
          <div className="power-gauge">
            <div
              className={`power-gauge-fill ${result.prediction === "spam" ? "danger" : "safe"}`}
              style={{ width: `${result.spam_probability * 100}%` }}
            />
          </div>
          <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
            {(result.spam_probability * 100).toFixed(0)}% spam probability
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div>
            <dt style={{ color: "var(--color-text-muted)" }}>Category</dt>
            <dd className="capitalize font-semibold" style={{ color: "var(--color-text)" }}>{result.category}</dd>
          </div>
          <div>
            <dt style={{ color: "var(--color-text-muted)" }}>Scanned</dt>
            <dd className="font-semibold" style={{ color: "var(--color-text)" }}>
              {new Date(result.scanned_at).toLocaleDateString()}
            </dd>
          </div>
        </dl>

        {result.suspicious_keywords.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--color-text-muted)" }}>
              Suspicious Keywords
            </p>
            <div className="flex flex-wrap gap-2">
              {result.suspicious_keywords.map((k) => (
                <span key={k} className="px-2 py-1 rounded text-xs font-semibold" style={{ background: "var(--color-surface-alt)", color: "var(--color-primary)" }}>
                  {k}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <p className="text-xs mt-6 text-center" style={{ color: "var(--color-text-muted)" }}>
        This is a read-only shared view from SpamShield AI.
      </p>
    </main>
  );
}
