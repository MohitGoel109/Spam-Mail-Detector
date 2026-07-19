import Link from "next/link";

export default function Home() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-24 text-center">
      <p
        className="font-display text-sm tracking-[0.3em] uppercase mb-3"
        style={{ color: "var(--color-secondary)" }}
      >
        Threat Detection Protocol
      </p>
      <h1 className="font-display text-5xl md:text-7xl mb-4" style={{ color: "var(--color-text)" }}>
        DETECT SPAM
        <br />
        <span style={{ color: "var(--color-primary)" }}>BEFORE IT STRIKES</span>
      </h1>
      <div className="slash-divider max-w-xs mx-auto" />
      <p className="text-lg mb-10 max-w-2xl mx-auto" style={{ color: "var(--color-text-muted)" }}>
        Upload or paste any email and let our AI model identify spam, phishing
        attempts, malicious links, and suspicious content within seconds.
      </p>
      <div className="flex gap-4 justify-center flex-wrap">
        <Link
          href="/analyze"
          className="power-btn px-8 py-3 rounded-md font-display text-xl tracking-wide"
          style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
        >
          ANALYZE EMAIL
        </Link>
        <Link
          href="/dashboard"
          className="power-btn px-8 py-3 rounded-md font-display text-xl tracking-wide"
          style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
        >
          VIEW DASHBOARD
        </Link>
      </div>
    </main>
  );
}
