"use client";

import { useEffect, useState } from "react";
import { getAdminStats, getAdminUsers, getAdminPredictions } from "@/lib/api";
import AnimatedCounter from "@/components/AnimatedCounter";
import { SkeletonList, SkeletonStatCard } from "@/components/Skeleton";

interface AdminStats {
  total_users: number;
  active_users: number;
  total_predictions: number;
  spam_predictions: number;
  safe_predictions: number;
}

interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  is_admin: boolean;
  scan_count: number;
  created_at: string;
}

interface AdminPrediction {
  id: string;
  user_id: string | null;
  prediction: string;
  category: string;
  confidence: number;
  created_at: string;
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [predictions, setPredictions] = useState<AdminPrediction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"users" | "predictions">("users");

  useEffect(() => {
    Promise.all([getAdminStats(), getAdminUsers(1), getAdminPredictions(1)])
      .then(([s, u, p]) => {
        setStats(s);
        setUsers(u.items ?? []);
        setPredictions(p.items ?? []);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load admin data"))
      .finally(() => setLoading(false));
  }, []);

  if (error) {
    return (
      <main className="max-w-5xl mx-auto px-6 py-16">
        <p style={{ color: "var(--color-text-muted)" }}>
          {error.includes("Admin access required")
            ? "This account doesn't have admin access."
            : error.includes("Missing authentication") || error.includes("Not authenticated")
            ? "Sign in with an admin account to view this page."
            : error}
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-6 py-16">
      <p className="font-display text-sm tracking-[0.3em] uppercase mb-1" style={{ color: "var(--color-secondary)" }}>
        Restricted Access
      </p>
      <h1 className="font-display text-4xl mb-1" style={{ color: "var(--color-text)" }}>
        ADMIN CONSOLE
      </h1>
      <div className="slash-divider max-w-[140px] mb-6" />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-10">
        {loading ? (
          <>
            <SkeletonStatCard /><SkeletonStatCard /><SkeletonStatCard /><SkeletonStatCard /><SkeletonStatCard />
          </>
        ) : (
          [
            { label: "Total Users", value: stats?.total_users ?? 0 },
            { label: "Active Users", value: stats?.active_users ?? 0 },
            { label: "Total Scans", value: stats?.total_predictions ?? 0 },
            { label: "Spam Found", value: stats?.spam_predictions ?? 0 },
            { label: "Safe Emails", value: stats?.safe_predictions ?? 0 },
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

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab("users")}
          className="power-btn px-4 py-2 rounded-md text-sm font-semibold"
          style={{
            background: tab === "users" ? "var(--color-primary)" : "transparent",
            color: tab === "users" ? "var(--color-bg)" : "var(--color-text)",
            border: "1px solid var(--color-border)",
          }}
        >
          Users
        </button>
        <button
          onClick={() => setTab("predictions")}
          className="power-btn px-4 py-2 rounded-md text-sm font-semibold"
          style={{
            background: tab === "predictions" ? "var(--color-primary)" : "transparent",
            color: tab === "predictions" ? "var(--color-bg)" : "var(--color-text)",
            border: "1px solid var(--color-border)",
          }}
        >
          All Scans
        </button>
      </div>

      {loading ? (
        <SkeletonList rows={5} />
      ) : tab === "users" ? (
        <div className="glass-card divide-y" style={{ borderColor: "var(--color-border)" }}>
          {users.length === 0 && <p className="p-5 text-sm" style={{ color: "var(--color-text-muted)" }}>No users found.</p>}
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between px-5 py-3" style={{ borderColor: "var(--color-border)" }}>
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{u.full_name || u.email}</p>
                <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{u.email} · {u.scan_count} scans</p>
              </div>
              <div className="flex items-center gap-3">
                {u.is_admin && (
                  <span className="text-xs px-2 py-1 rounded font-semibold" style={{ background: "var(--color-surface-alt)", color: "var(--color-primary)" }}>
                    ADMIN
                  </span>
                )}
                <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                  {new Date(u.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass-card divide-y" style={{ borderColor: "var(--color-border)" }}>
          {predictions.length === 0 && <p className="p-5 text-sm" style={{ color: "var(--color-text-muted)" }}>No scans found.</p>}
          {predictions.map((p) => (
            <div key={p.id} className="flex items-center justify-between px-5 py-3" style={{ borderColor: "var(--color-border)" }}>
              <div>
                <p className="text-sm font-semibold capitalize" style={{ color: "var(--color-text)" }}>
                  {p.prediction.replace("_", " ")} · {p.category}
                </p>
                <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                  {new Date(p.created_at).toLocaleString()}
                </p>
              </div>
              <span className="font-display text-lg" style={{ color: "var(--color-primary)" }}>
                {(p.confidence * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
