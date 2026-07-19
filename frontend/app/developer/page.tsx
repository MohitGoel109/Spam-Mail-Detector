"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createApiKey, getApiKeys, revokeApiKey, type ApiKeyInfo } from "@/lib/api";

export default function DeveloperPage() {
  const [keys, setKeys] = useState<ApiKeyInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState("");
  const [newKey, setNewKey] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  function loadKeys() {
    getApiKeys()
      .then(setKeys)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadKeys();
  }, []);

  async function handleCreate() {
    setCreating(true);
    try {
      const res = await createApiKey(label || undefined);
      setNewKey(res.api_key);
      setLabel("");
      loadKeys();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create key");
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(id: string) {
    try {
      await revokeApiKey(id);
      toast.success("API key revoked");
      loadKeys();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to revoke key");
    }
  }

  if (error) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-16">
        <p style={{ color: "var(--color-text-muted)" }}>
          {error.includes("Missing authentication") || error.includes("Not authenticated")
            ? "Sign in to manage API keys."
            : error}
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <p className="font-display text-sm tracking-[0.3em] uppercase mb-1" style={{ color: "var(--color-secondary)" }}>
        Developer Access
      </p>
      <h1 className="font-display text-4xl mb-1" style={{ color: "var(--color-text)" }}>
        API KEYS
      </h1>
      <div className="slash-divider max-w-[140px] mb-6" />
      <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
        Use an API key to call <code className="px-1 rounded" style={{ background: "var(--color-surface-alt)" }}>POST /api/v1/predict</code> from
        your own scripts, in place of a login token. Send it as{" "}
        <code className="px-1 rounded" style={{ background: "var(--color-surface-alt)" }}>Authorization: Bearer sk_live_...</code>.
      </p>

      {newKey && (
        <div className="glass-card p-4 mb-6" style={{ borderColor: "var(--color-primary)" }}>
          <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--color-primary)" }}>
            Your new key (copy it now — shown only once)
          </p>
          <div className="flex items-center gap-2">
            <code className="text-xs break-all flex-1 p-2 rounded" style={{ background: "var(--color-surface-alt)", color: "var(--color-text)" }}>
              {newKey}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(newKey).catch(() => {});
                toast.success("Copied");
              }}
              className="power-btn text-xs px-3 py-2 rounded-md font-semibold"
              style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
            >
              Copy
            </button>
          </div>
        </div>
      )}

      <div className="glass-card p-4 mb-6 flex items-center gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Label (optional, e.g. 'my script')"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="flex-1 min-w-[180px] bg-transparent rounded-lg px-3 py-2 text-sm focus:outline-none"
          style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
        />
        <button
          onClick={handleCreate}
          disabled={creating}
          className="power-btn px-4 py-2 rounded-md text-sm font-semibold disabled:opacity-50"
          style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
        >
          {creating ? "Creating..." : "Generate New Key"}
        </button>
      </div>

      {loading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : keys.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>No API keys yet.</p>
      ) : (
        <div className="glass-card divide-y" style={{ borderColor: "var(--color-border)" }}>
          {keys.map((k) => (
            <div key={k.id} className="flex items-center justify-between px-5 py-3" style={{ borderColor: "var(--color-border)" }}>
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>
                  {k.label || "Unlabeled key"}
                </p>
                <p className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>
                  {k.key_prefix}... · {k.usage_count} calls
                  {k.last_used_at && ` · last used ${new Date(k.last_used_at).toLocaleDateString()}`}
                </p>
              </div>
              <button
                onClick={() => handleRevoke(k.id)}
                className="power-btn text-xs px-3 py-1.5 rounded-md font-semibold"
                style={{ border: "1px solid var(--color-danger)", color: "var(--color-danger)" }}
              >
                Revoke
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
