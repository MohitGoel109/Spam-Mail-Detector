"use client";

import Link from "next/link";
import ThemeSwitcher from "./ThemeSwitcher";
import SoundToggle from "./SoundToggle";
import MusicPlayer from "./MusicPlayer";
import { useAuth } from "@/contexts/AuthContext";

const baseLinks = [
  { href: "/", label: "Home" },
  { href: "/analyze", label: "Spam Detector" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/history", label: "History" },
  { href: "/developer", label: "Developer" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const links = user?.is_admin ? [...baseLinks, { href: "/admin", label: "Admin" }] : baseLinks;

  return (
    <nav
      className="sticky top-0 z-50 backdrop-blur-lg border-b"
      style={{ background: "color-mix(in srgb, var(--color-bg) 80%, transparent)", borderColor: "var(--color-border)" }}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="font-display text-2xl tracking-wide" style={{ color: "var(--color-primary)" }}>
          SPAMSHIELD<span style={{ color: "var(--color-text)" }}>.AI</span>
        </Link>
        <div className="hidden md:flex gap-6 text-sm font-semibold uppercase tracking-wide">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              data-tour={l.href === "/analyze" ? "analyze" : l.href === "/dashboard" ? "dashboard" : undefined}
              className="hover:opacity-80 transition"
              style={{ color: "var(--color-text-muted)" }}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <MusicPlayer />
          <SoundToggle />
          <ThemeSwitcher />
          {user ? (
            <div className="hidden sm:flex items-center gap-3 text-sm">
              <span style={{ color: "var(--color-text-muted)" }}>{user.email}</span>
              <button
                onClick={logout}
                className="power-btn px-3 py-1.5 rounded-md text-sm"
                style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="power-btn px-4 py-1.5 rounded-md text-sm font-bold uppercase"
              style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
