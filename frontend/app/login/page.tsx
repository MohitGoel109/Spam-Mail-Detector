"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { login, signup } = useAuth();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
        toast.success("Signed in");
      } else {
        await signup(email, password, fullName || undefined);
        toast.success("Account created");
      }
      router.push("/analyze");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-md mx-auto px-6 py-24">
      <p className="font-display text-sm tracking-[0.3em] uppercase mb-1" style={{ color: "var(--color-secondary)" }}>
        Access Terminal
      </p>
      <h1 className="font-display text-4xl mb-1" style={{ color: "var(--color-text)" }}>
        {mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}
      </h1>
      <div className="slash-divider max-w-[120px]" />

      <div className="glass-card p-8">
        <p className="text-sm mb-6" style={{ color: "var(--color-text-muted)" }}>
          {mode === "login"
            ? "Access your spam detection dashboard."
            : "Start analyzing emails with AI."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="text-sm block mb-1" style={{ color: "var(--color-text-muted)" }}>
                Full Name (optional)
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-transparent rounded-lg px-4 py-2 focus:outline-none"
                style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
              />
            </div>
          )}
          <div>
            <label className="text-sm block mb-1" style={{ color: "var(--color-text-muted)" }}>
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent rounded-lg px-4 py-2 focus:outline-none"
              style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
            />
          </div>
          <div>
            <label className="text-sm block mb-1" style={{ color: "var(--color-text-muted)" }}>
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-transparent rounded-lg px-4 py-2 focus:outline-none"
              style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="power-btn w-full py-2 rounded-lg font-display text-xl tracking-wide disabled:opacity-50"
            style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
          >
            {loading ? "PLEASE WAIT..." : mode === "login" ? "SIGN IN" : "SIGN UP"}
          </button>
        </form>

        <button
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="text-sm mt-4 hover:opacity-80 transition"
          style={{ color: "var(--color-text-muted)" }}
        >
          {mode === "login" ? "Need an account? Sign up" : "Have an account? Sign in"}
        </button>
      </div>
    </main>
  );
}
