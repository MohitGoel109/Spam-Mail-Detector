"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getHistory, exportHistoryCsv } from "@/lib/api";
import { SkeletonList } from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";

interface HistoryItem {
  id: string;
  filename: string | null;
  prediction: string;
  confidence: number;
  category: string;
  scanned_at: string;
}

const CATEGORY_VAR: Record<string, string> = {
  safe: "var(--color-success)",
  suspicious: "var(--color-warning)",
  phishing: "var(--color-danger)",
  spam: "var(--color-danger)",
};

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const pageSize = 20;

  useEffect(() => {
    setLoading(true);
    getHistory(page)
      .then((res) => {
        setItems(res.items ?? []);
        setTotal(res.total ?? 0);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [page]);

  async function handleExport() {
    setExporting(true);
    try {
      await exportHistoryCsv();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

  if (error) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-16">
        <p style={{ color: "var(--color-text-muted)" }}>
          {error.includes("Missing authentication") || error.includes("Not authenticated")
            ? "Sign in to view your prediction history."
            : error}
        </p>
      </main>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <main className="max-w-4xl mx-auto px-6 py-16">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
        <div>
          <p className="font-display text-sm tracking-[0.3em] uppercase mb-1" style={{ color: "var(--color-secondary)" }}>
            Battle Log
          </p>
          <h1 className="font-display text-4xl" style={{ color: "var(--color-text)" }}>
            HISTORY
          </h1>
        </div>
        {!loading && items.length > 0 && (
          <button
            onClick={handleExport}
            disabled={exporting}
            className="power-btn px-4 py-2 rounded-md text-sm font-semibold disabled:opacity-50"
            style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
          >
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        )}
      </div>
      <div className="slash-divider max-w-[120px] mb-6" />

      {loading ? (
        <SkeletonList rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No History Yet"
          description="Your scanned emails will show up here once you start analyzing."
          actionLabel="Analyze Email"
          actionHref="/analyze"
        />
      ) : (
        <div className="glass-card divide-y" style={{ borderColor: "var(--color-border)" }}>
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between px-5 py-4" style={{ borderColor: "var(--color-border)" }}>
              <div className="flex items-center gap-3">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    background: CATEGORY_VAR[item.category] ?? "var(--color-text-muted)",
                    boxShadow: `0 0 6px ${CATEGORY_VAR[item.category] ?? "transparent"}`,
                  }}
                />
                <div>
                  <p className="text-sm font-semibold capitalize" style={{ color: "var(--color-text)" }}>
                    {item.prediction.replace("_", " ")} {item.filename && `· ${item.filename}`}
                  </p>
                  <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                    {new Date(item.scanned_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <span className="font-display text-lg" style={{ color: "var(--color-primary)" }}>
                {(item.confidence * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-6 text-sm">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="disabled:opacity-30 hover:opacity-80 transition"
            style={{ color: "var(--color-text)" }}
          >
            Previous
          </button>
          <span style={{ color: "var(--color-text-muted)" }}>
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="disabled:opacity-30 hover:opacity-80 transition"
            style={{ color: "var(--color-text)" }}
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}
