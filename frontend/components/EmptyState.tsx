import { ShieldQuestion } from "lucide-react";

export default function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="glass-card flex flex-col items-center text-center py-16 px-6">
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
        style={{ background: "var(--color-surface-alt)", border: "1px solid var(--color-border)" }}
      >
        <ShieldQuestion size={28} style={{ color: "var(--color-primary)" }} />
      </div>
      <h3 className="font-display text-2xl mb-1" style={{ color: "var(--color-text)" }}>
        {title}
      </h3>
      <p className="text-sm mb-6 max-w-sm" style={{ color: "var(--color-text-muted)" }}>
        {description}
      </p>
      {actionLabel && actionHref && (
        <a
          href={actionHref}
          className="power-btn px-5 py-2 rounded-md font-display text-lg tracking-wide"
          style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
        >
          {actionLabel}
        </a>
      )}
    </div>
  );
}
