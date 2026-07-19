"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ScanSearch, LayoutDashboard, History } from "lucide-react";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/analyze", label: "Scan", icon: ScanSearch },
  { href: "/dashboard", label: "Stats", icon: LayoutDashboard },
  { href: "/history", label: "History", icon: History },
];

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-lg"
      style={{
        background: "color-mix(in srgb, var(--color-bg) 90%, transparent)",
        borderColor: "var(--color-border)",
      }}
    >
      <div className="flex items-center justify-around h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1 text-xs flex-1 py-2"
              style={{ color: active ? "var(--color-primary)" : "var(--color-text-muted)" }}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 2} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
