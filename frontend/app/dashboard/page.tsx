"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { getDashboardStats, getAchievements, getRescans, cancelRescan, type Badge, type RescanInfo } from "@/lib/api";
import AnimatedCounter from "@/components/AnimatedCounter";
import { SkeletonStatCard } from "@/components/Skeleton";
import EmptyState from "@/components/EmptyState";
import { toast } from "sonner";

interface Stats {
  total_emails: number;
  spam_emails: number;
  safe_emails: number;
  total_reports: number;
  rank_title: string;
  scan_count: number;
  scans_remaining_today: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [rescans, setRescans] = useState<RescanInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  function loadAll() {
    Promise.all([getDashboardStats(), getAchievements(), getRescans()])
      .then(([s, a, r]) => {
        setStats(s);
        setBadges(a.badges);
        setRescans(r.filter((rs) => !rs.completed));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCancelRescan(id: string) {
    try {
      await cancelRescan(id);
      setRescans((prev) => prev.filter((r) => r.id !== id));
      toast.success("Rescan cancelled");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to cancel");
    }
  }

  if (error) {
    return (
      <main className="max-w-5xl mx-auto px-6 py-16">
        <p style={{ color: "var(--color-text-muted)" }}>
          {error.includes("Missing authentication") || error.includes("Not authenticated")
            ? "Sign in to view your dashboard."
            : error}
        </p>
      </main>
    );
  }

  const pieData = stats
    ? [
        { name: "Spam", value: stats.spam_emails },
        { name: "Safe", value: stats.safe_emails },
      ]
    : [];

  const resolvedColors =
    typeof window !== "undefined"
      ? ["--color-danger", "--color-success"].map(
          (v) => getComputedStyle(document.documentElement).getPropertyValue(v) || "#999"
        )
      : ["#ef4444", "#22c55e"];

  return (
    <main className="max-w-5xl mx-auto px-6 py-16">
      <p className="font-display text-sm tracking-[0.3em] uppercase mb-1" style={{ color: "var(--color-secondary)" }}>
        Command Center
      </p>
      <h1 className="font-display text-4xl mb-1" style={{ color: "var(--color-text)" }}>
        DASHBOARD
      </h1>
      <div className="slash-divider max-w-[140px] mb-2" />

      {stats && (
        <div className="glass-card inline-block px-4 py-2 mb-6">
          <span className="text-xs uppercase tracking-wide mr-2" style={{ color: "var(--color-text-muted)" }}>
            Rank
          </span>
          <span className="font-display text-xl" style={{ color: "var(--color-primary)" }}>
            {stats.rank_title}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {loading ? (
          <>
            <SkeletonStatCard /><SkeletonStatCard /><SkeletonStatCard /><SkeletonStatCard />
          </>
        ) : (
          [
            { label: "Total Emails", value: stats?.total_emails ?? 0 },
            { label: "Spam Detected", value: stats?.spam_emails ?? 0 },
            { label: "Safe Emails", value: stats?.safe_emails ?? 0 },
            { label: "Scans Left Today", value: stats?.scans_remaining_today ?? 0 },
          ].map((s) => (
            <div key={s.label} className="glass-card p-4">
              <p className="text-xs uppercase tracking-wide mb-1" style={{ color: "var(--color-text-muted)" }}>
                {s.label}
              </p>
              <p className="font-display text-3xl" style={{ color: "var(--color-primary)" }}>
                <AnimatedCounter value={s.value} />
              </p>
            </div>
          ))
        )}
      </div>

      {!loading && stats && stats.total_emails > 0 && (
        <div className="glass-card p-6 h-80 mb-10">
          <h2 className="font-display text-2xl mb-4" style={{ color: "var(--color-text)" }}>
            SPAM VS SAFE
          </h2>
          <ResponsiveContainer width="100%" height="90%">
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} label>
                {pieData.map((_, i) => (
                  <Cell key={i} fill={resolvedColors[i % resolvedColors.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {!loading && stats && stats.total_emails === 0 && (
        <div className="mb-10">
          <EmptyState
            title="No Scans Yet"
            description="Head to the Spam Detector to analyze your first email and start building your stats."
            actionLabel="Analyze Email"
            actionHref="/analyze"
          />
        </div>
      )}

      {!loading && badges.length > 0 && (
        <div className="mb-10">
          <h2 className="font-display text-2xl mb-4" style={{ color: "var(--color-text)" }}>
            ACHIEVEMENTS
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className="glass-card p-3 text-center"
                style={{ opacity: b.earned ? 1 : 0.35, borderColor: b.earned ? "var(--color-primary)" : "var(--color-border)" }}
                title={b.description}
              >
                <p className="font-display text-sm mb-1" style={{ color: b.earned ? "var(--color-primary)" : "var(--color-text-muted)" }}>
                  {b.label}
                </p>
                <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && rescans.length > 0 && (
        <div>
          <h2 className="font-display text-2xl mb-4" style={{ color: "var(--color-text)" }}>
            SCHEDULED RESCANS
          </h2>
          <div className="glass-card divide-y" style={{ borderColor: "var(--color-border)" }}>
            {rescans.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-5 py-3" style={{ borderColor: "var(--color-border)" }}>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>
                  Recheck scheduled for {new Date(r.run_at).toLocaleString()}
                </p>
                <button
                  onClick={() => handleCancelRescan(r.id)}
                  className="power-btn text-xs px-3 py-1.5 rounded-md font-semibold"
                  style={{ border: "1px solid var(--color-danger)", color: "var(--color-danger)" }}
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
