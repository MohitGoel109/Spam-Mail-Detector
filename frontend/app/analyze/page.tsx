"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  predictEmail,
  predictFile,
  predictBatch,
  downloadReport,
  createShareLink,
  scheduleRescan,
  getQuota,
  type PredictResponse,
} from "@/lib/api";
import { playResultSound } from "@/lib/sound";
import { useTheme } from "@/contexts/ThemeContext";
import { triggerWeatherBoost } from "@/lib/fx";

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

const MAX_BATCH_FILES = 10;
const SHAKE_THEMES = new Set(["inferno", "thunder", "abyss"]);

function ResultCard({ result }: { result: PredictResponse }) {
  const { themeId } = useTheme();
  const [shaking, setShaking] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<"pdf" | "html" | null>(null);
  const [sharing, setSharing] = useState(false);
  const [showRescan, setShowRescan] = useState(false);
  const [rescanHours, setRescanHours] = useState(24);
  const [scheduling, setScheduling] = useState(false);
  const [rescanScheduled, setRescanScheduled] = useState(false);

  useEffect(() => {
    playResultSound(result.prediction === "spam");
    if (result.prediction === "spam") {
      triggerWeatherBoost();
    }
    if (SHAKE_THEMES.has(themeId)) {
      setShaking(true);
      const t = setTimeout(() => setShaking(false), 400);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.id]);

  const isDanger = result.prediction === "spam";
  const gaugeClass = isDanger ? "danger" : "safe";
  const categoryColor = CATEGORY_VAR[result.category] ?? "var(--color-primary)";

  async function handleDownload(format: "pdf" | "html") {
    setDownloading(format);
    try {
      await downloadReport(result.id, format);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Download failed");
    } finally {
      setDownloading(null);
    }
  }

  async function handleShare() {
    setSharing(true);
    try {
      const token = await createShareLink(result.id);
      const url = `${window.location.origin}/share/${token}`;
      setShareUrl(url);
      await navigator.clipboard.writeText(url).catch(() => {});
      toast.success("Share link copied to clipboard");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create share link");
    } finally {
      setSharing(false);
    }
  }

  async function handleScheduleRescan() {
    setScheduling(true);
    try {
      await scheduleRescan(result.id, rescanHours);
      setRescanScheduled(true);
      setShowRescan(false);
      toast.success(`Rescan scheduled in ${rescanHours}h`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to schedule rescan");
    } finally {
      setScheduling(false);
    }
  }

  return (
    <div
      className={`glass-card p-6 result-reveal result-reveal-glow ${shaking ? "result-shake" : ""}`}
      style={
        {
          borderColor: categoryColor,
          borderWidth: 1,
          "--glow-color": categoryColor,
        } as React.CSSProperties
      }
    >
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-display text-3xl tracking-wide" style={{ color: categoryColor }}>
          {CATEGORY_LABEL[result.category]}
        </h2>
        <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>{result.model_version}</span>
      </div>
      {result.filename && (
        <p className="text-xs mb-4" style={{ color: "var(--color-text-muted)" }}>{result.filename}</p>
      )}

      <div className="mb-5">
        <div className="flex justify-between text-xs mb-1 uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>
          <span>Spam Probability</span>
          <span className="font-display text-sm" style={{ color: "var(--color-text)" }}>
            {(result.spam_probability * 100).toFixed(0)}%
          </span>
        </div>
        <div className="power-gauge">
          <div className={`power-gauge-fill ${gaugeClass}`} style={{ width: `${result.spam_probability * 100}%` }} />
        </div>
      </div>

      <div className="mb-5">
        <div className="flex justify-between text-xs mb-1 uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>
          <span>Confidence</span>
          <span className="font-display text-sm" style={{ color: "var(--color-text)" }}>
            {(result.confidence * 100).toFixed(0)}%
          </span>
        </div>
        <div className="power-gauge">
          <div className="power-gauge-fill" style={{ width: `${result.confidence * 100}%` }} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-4 text-sm mb-4">
        <div>
          <dt style={{ color: "var(--color-text-muted)" }}>Category</dt>
          <dd className="capitalize font-semibold" style={{ color: "var(--color-text)" }}>{result.category}</dd>
        </div>
        <div>
          <dt style={{ color: "var(--color-text-muted)" }}>Links Found</dt>
          <dd className="font-semibold" style={{ color: "var(--color-text)" }}>{result.num_links}</dd>
        </div>
      </dl>

      {result.top_contributors.length > 0 && (
        <div className="mb-4">
          <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--color-text-muted)" }}>
            Why This Was Flagged
          </p>
          <div className="space-y-1.5">
            {result.top_contributors.map((c) => (
              <div key={c.term} className="flex items-center gap-2 text-xs">
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ background: c.direction === "spam" ? "var(--color-danger)" : "var(--color-success)" }}
                />
                <span className="font-mono" style={{ color: "var(--color-text)" }}>{c.term}</span>
                <span style={{ color: "var(--color-text-muted)" }}>
                  ({c.direction === "spam" ? "+" : "-"}{Math.abs(c.weight)})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.suspicious_keywords.length > 0 && (
        <div className="mb-4">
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

      {result.suspicious_urls.length > 0 && (
        <div className="mb-4">
          <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--color-text-muted)" }}>
            Suspicious URLs
          </p>
          <ul className="text-xs space-y-1">
            {result.suspicious_urls.map((u) => (
              <li key={u} className="break-all" style={{ color: "var(--color-danger)" }}>{u}</li>
            ))}
          </ul>
          {result.url_reputation?.checked && (
            <p className="text-xs mt-2" style={{ color: result.url_reputation.flagged_count > 0 ? "var(--color-danger)" : "var(--color-text-muted)" }}>
              {result.url_reputation.flagged_count > 0
                ? `⚠ ${result.url_reputation.flagged_count} URL(s) flagged by Google Safe Browsing`
                : "No known threats found in Safe Browsing database"}
            </p>
          )}
        </div>
      )}

      {result.breach_check?.checked && (
        <div className="mb-4">
          <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--color-text-muted)" }}>
            Sender Breach Check
          </p>
          <p className="text-xs" style={{ color: result.breach_check.breach_count > 0 ? "var(--color-danger)" : "var(--color-text-muted)" }}>
            {result.breach_check.breach_count > 0
              ? `⚠ Sender email found in ${result.breach_check.breach_count} known data breach(es)`
              : "Sender email not found in known breaches"}
          </p>
        </div>
      )}

      <div className="flex gap-2 flex-wrap pt-3" style={{ borderTop: "1px solid var(--color-border)" }}>
        <button
          onClick={() => handleDownload("pdf")}
          disabled={downloading !== null}
          className="power-btn px-3 py-2 rounded-md text-xs font-semibold mt-3 disabled:opacity-50"
          style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
        >
          {downloading === "pdf" ? "..." : "Download PDF"}
        </button>
        <button
          onClick={() => handleDownload("html")}
          disabled={downloading !== null}
          className="power-btn px-3 py-2 rounded-md text-xs font-semibold mt-3 disabled:opacity-50"
          style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
        >
          {downloading === "html" ? "..." : "Download HTML"}
        </button>
        <button
          onClick={handleShare}
          disabled={sharing}
          className="power-btn px-3 py-2 rounded-md text-xs font-semibold mt-3 disabled:opacity-50"
          style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
        >
          {sharing ? "..." : shareUrl ? "Link Copied ✓" : "Share Report"}
        </button>
        {result.suspicious_urls.length > 0 && !rescanScheduled && (
          <button
            onClick={() => setShowRescan((s) => !s)}
            className="power-btn px-3 py-2 rounded-md text-xs font-semibold mt-3"
            style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
          >
            Schedule Rescan
          </button>
        )}
        {rescanScheduled && (
          <span className="text-xs mt-3 self-center" style={{ color: "var(--color-success)" }}>
            Rescan scheduled ✓
          </span>
        )}
      </div>

      {showRescan && (
        <div className="mt-3 p-3 rounded-md flex items-center gap-3" style={{ background: "var(--color-surface-alt)" }}>
          <label className="text-xs" style={{ color: "var(--color-text-muted)" }}>Recheck in</label>
          <select
            value={rescanHours}
            onChange={(e) => setRescanHours(Number(e.target.value))}
            className="text-xs rounded px-2 py-1 bg-transparent"
            style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
          >
            <option value={1}>1 hour</option>
            <option value={24}>24 hours</option>
            <option value={168}>7 days</option>
          </select>
          <button
            onClick={handleScheduleRescan}
            disabled={scheduling}
            className="power-btn text-xs px-3 py-1.5 rounded-md font-semibold"
            style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
          >
            {scheduling ? "..." : "Confirm"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function AnalyzePage() {
  const [mode, setMode] = useState<"single" | "batch">("single");
  const [emailText, setEmailText] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [batchResults, setBatchResults] = useState<PredictResponse[]>([]);
  const [batchFailed, setBatchFailed] = useState<{ filename: string; error: string }[]>([]);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [idle, setIdle] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    getQuota().then((q) => setRemaining(q.scans_remaining_today));
  }, [result, batchResults]);

  // Idle glow: pulse the Analyze button after 8s of no interaction.
  useEffect(() => {
    function resetIdle() {
      setIdle(false);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => setIdle(true), 8000);
    }
    resetIdle();
    window.addEventListener("mousemove", resetIdle);
    window.addEventListener("keydown", resetIdle);
    return () => {
      window.removeEventListener("mousemove", resetIdle);
      window.removeEventListener("keydown", resetIdle);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+Enter to analyze, "/" to focus the textarea.
  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const isTyping = target.tagName === "TEXTAREA" || target.tagName === "INPUT";

      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleAnalyze();
      } else if (e.key === "/" && !isTyping) {
        e.preventDefault();
        textareaRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, emailText, file, batchFiles]);

  async function handleAnalyze() {
    setIdle(false);
    if (mode === "single") {
      if (!emailText.trim() && !file) {
        toast.error("Paste email content or upload a file first.");
        return;
      }
      setLoading(true);
      setResult(null);
      try {
        const res = file ? await predictFile(file) : await predictEmail(emailText, senderEmail);
        setResult(res);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Analysis failed");
      } finally {
        setLoading(false);
      }
    } else {
      if (batchFiles.length === 0) {
        toast.error("Select at least one file to batch scan.");
        return;
      }
      setLoading(true);
      setBatchResults([]);
      setBatchFailed([]);
      try {
        const res = await predictBatch(batchFiles);
        setBatchResults(res.results);
        setBatchFailed(res.failed);
        if (res.failed.length > 0) {
          toast.error(`${res.failed.length} file(s) failed to process`);
        }
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Batch scan failed");
      } finally {
        setLoading(false);
      }
    }
  }

  function handleBatchFileSelect(files: FileList | null) {
    if (!files) return;
    const arr = Array.from(files);
    if (arr.length > MAX_BATCH_FILES) {
      toast.error(`Max ${MAX_BATCH_FILES} files per batch. Only the first ${MAX_BATCH_FILES} will be used.`);
      setBatchFiles(arr.slice(0, MAX_BATCH_FILES));
    } else {
      setBatchFiles(arr);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
        <div>
          <p className="font-display text-sm tracking-[0.3em] uppercase mb-1" style={{ color: "var(--color-secondary)" }}>
            Scan Terminal
          </p>
          <h1 className="font-display text-4xl" style={{ color: "var(--color-text)" }}>
            ANALYZE EMAIL
          </h1>
        </div>
        {remaining !== null && (
          <span
            className="text-xs px-3 py-1.5 rounded-md font-semibold"
            style={{ background: "var(--color-surface-alt)", color: remaining <= 5 ? "var(--color-danger)" : "var(--color-text-muted)" }}
          >
            {remaining} scans remaining today
          </span>
        )}
      </div>
      <p className="mb-1" style={{ color: "var(--color-text-muted)" }}>
        Paste raw email content, upload a single file, or batch-scan multiple files at once.
      </p>
      <p className="text-xs mb-6" style={{ color: "var(--color-text-muted)" }}>
        Shortcuts: <kbd className="px-1 py-0.5 rounded" style={{ background: "var(--color-surface-alt)" }}>Ctrl+Enter</kbd> to analyze,{" "}
        <kbd className="px-1 py-0.5 rounded" style={{ background: "var(--color-surface-alt)" }}>/</kbd> to focus the text box.
      </p>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setMode("single")}
          className="power-btn px-4 py-2 rounded-md text-sm font-semibold"
          style={{
            background: mode === "single" ? "var(--color-primary)" : "transparent",
            color: mode === "single" ? "var(--color-bg)" : "var(--color-text)",
            border: "1px solid var(--color-border)",
          }}
        >
          Single Scan
        </button>
        <button
          onClick={() => setMode("batch")}
          className="power-btn px-4 py-2 rounded-md text-sm font-semibold"
          style={{
            background: mode === "batch" ? "var(--color-primary)" : "transparent",
            color: mode === "batch" ? "var(--color-bg)" : "var(--color-text)",
            border: "1px solid var(--color-border)",
          }}
        >
          Batch Scan
        </button>
      </div>

      <div className="glass-card p-6 mb-6">
        {mode === "single" ? (
          <>
            <textarea
              ref={textareaRef}
              className="w-full h-48 bg-transparent rounded-lg p-4 text-sm focus:outline-none resize-none"
              style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
              placeholder="Paste email content here..."
              value={emailText}
              onChange={(e) => {
                setEmailText(e.target.value);
                setFile(null);
              }}
            />
            <input
              type="email"
              placeholder="Sender email (optional — enables breach check)"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              className="w-full bg-transparent rounded-lg px-4 py-2 mt-3 text-sm focus:outline-none"
              style={{ border: "1px solid var(--color-border)", color: "var(--color-text)" }}
            />
            <div className="flex items-center justify-between mt-4 flex-wrap gap-3">
              <input
                type="file"
                accept=".txt,.pdf,.eml"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setFile(f);
                  if (f) setEmailText("");
                }}
                className="text-sm"
                style={{ color: "var(--color-text-muted)" }}
              />
              <button
                data-tour="analyze-btn"
                onClick={handleAnalyze}
                disabled={loading}
                className={`power-btn px-6 py-2 rounded-lg font-display text-lg tracking-wide disabled:opacity-50 ${idle && !loading ? "idle-glow" : ""}`}
                style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
              >
                {loading ? "SCANNING..." : "ANALYZE"}
              </button>
            </div>
          </>
        ) : (
          <>
            <input
              type="file"
              accept=".txt,.pdf,.eml"
              multiple
              onChange={(e) => handleBatchFileSelect(e.target.files)}
              className="text-sm mb-3 block"
              style={{ color: "var(--color-text-muted)" }}
            />
            <p className="text-xs mb-4" style={{ color: "var(--color-text-muted)" }}>
              {batchFiles.length} file(s) selected · max {MAX_BATCH_FILES} per batch
            </p>
            {batchFiles.length > 0 && (
              <ul className="text-xs mb-4 space-y-1">
                {batchFiles.map((f) => (
                  <li key={f.name} style={{ color: "var(--color-text)" }}>· {f.name}</li>
                ))}
              </ul>
            )}
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className={`power-btn px-6 py-2 rounded-lg font-display text-lg tracking-wide disabled:opacity-50 ${idle && !loading ? "idle-glow" : ""}`}
              style={{ background: "var(--color-primary)", color: "var(--color-bg)" }}
            >
              {loading ? "SCANNING..." : `ANALYZE ${batchFiles.length || ""} FILES`}
            </button>
          </>
        )}
      </div>

      {mode === "single" && result && <ResultCard result={result} />}

      {mode === "batch" && batchResults.length > 0 && (
        <div className="space-y-4">
          {batchResults.map((r) => (
            <ResultCard key={r.id} result={r} />
          ))}
        </div>
      )}

      {mode === "batch" && batchFailed.length > 0 && (
        <div className="glass-card p-4 mt-4" style={{ borderColor: "var(--color-danger)" }}>
          <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--color-danger)" }}>
            Failed to process
          </p>
          {batchFailed.map((f, i) => (
            <p key={i} className="text-xs" style={{ color: "var(--color-text-muted)" }}>
              {f.filename}: {f.error}
            </p>
          ))}
        </div>
      )}
    </main>
  );
}
