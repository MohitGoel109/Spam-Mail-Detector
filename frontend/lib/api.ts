const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const TOKEN_KEY = "spamshield-token";

function authHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleError(res: Response, fallback: string): Promise<never> {
  const body = await res.json().catch(() => ({ detail: fallback }));
  const detail = typeof body.detail === "string" ? body.detail : fallback;
  throw new Error(detail);
}

export interface Contributor {
  term: string;
  weight: number;
  direction: "spam" | "safe";
}

export interface PredictResponse {
  id: string;
  filename: string | null;
  prediction: "spam" | "not_spam";
  confidence: number;
  spam_probability: number;
  category: "safe" | "suspicious" | "phishing" | "spam";
  suspicious_keywords: string[];
  suspicious_urls: string[];
  num_links: number;
  model_version: string;
  top_contributors: Contributor[];
  url_reputation: { checked: boolean; flagged_count: number; flagged_urls: string[] } | null;
  breach_check: { checked: boolean; breach_count: number; breaches: string[] } | null;
  scanned_at: string;
}

export interface BatchPredictResponse {
  results: PredictResponse[];
  failed: { filename: string; error: string }[];
  scans_remaining_today: number | null;
}

export async function predictEmail(emailText: string, senderEmail?: string): Promise<PredictResponse> {
  const res = await fetch(`${API_URL}/api/v1/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ email_text: emailText, sender_email: senderEmail || undefined }),
  });
  if (!res.ok) await handleError(res, "Prediction failed");
  return res.json();
}

export async function predictFile(file: File): Promise<PredictResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}/api/v1/predict/file`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  if (!res.ok) await handleError(res, "Prediction failed");
  return res.json();
}

export async function predictBatch(files: File[]): Promise<BatchPredictResponse> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  const res = await fetch(`${API_URL}/api/v1/predict/batch`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  if (!res.ok) await handleError(res, "Batch scan failed");
  return res.json();
}

export async function getQuota() {
  const res = await fetch(`${API_URL}/api/v1/predict/quota`, { headers: authHeaders() });
  if (!res.ok) return { scans_remaining_today: null, daily_quota: null };
  return res.json();
}

export async function getHistory(page = 1) {
  const res = await fetch(`${API_URL}/api/v1/history?page=${page}`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to load history");
  return res.json();
}

export async function exportHistoryCsv() {
  const res = await fetch(`${API_URL}/api/v1/history/export`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to export history");
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "scan-history.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function downloadReport(predictionId: string, format: "pdf" | "html") {
  const res = await fetch(`${API_URL}/api/v1/report/${predictionId}/download?format=${format}`, {
    headers: authHeaders(),
  });
  if (!res.ok) await handleError(res, "Failed to download report");
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `report-${predictionId}.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function createShareLink(predictionId: string): Promise<string> {
  const res = await fetch(`${API_URL}/api/v1/report/${predictionId}/share`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) await handleError(res, "Failed to create share link");
  const data = await res.json();
  return data.share_token;
}

export async function revokeShareLink(predictionId: string) {
  const res = await fetch(`${API_URL}/api/v1/report/${predictionId}/share`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) await handleError(res, "Failed to revoke share link");
}

export async function getSharedReport(token: string) {
  const res = await fetch(`${API_URL}/api/v1/share/${token}`);
  if (!res.ok) await handleError(res, "Failed to load shared report");
  return res.json();
}

export async function getDashboardStats() {
  const res = await fetch(`${API_URL}/api/v1/dashboard`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to load dashboard");
  return res.json();
}

export async function getAdminStats() {
  const res = await fetch(`${API_URL}/api/v1/admin/stats`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to load admin stats");
  return res.json();
}

export async function getAdminUsers(page = 1) {
  const res = await fetch(`${API_URL}/api/v1/admin/users?page=${page}`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to load users");
  return res.json();
}

export async function getAdminPredictions(page = 1) {
  const res = await fetch(`${API_URL}/api/v1/admin/predictions?page=${page}`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to load predictions");
  return res.json();
}

export interface ApiKeyInfo {
  id: string;
  key_prefix: string;
  label: string | null;
  usage_count: number;
  last_used_at: string | null;
  created_at: string;
}

export async function createApiKey(label?: string): Promise<{ api_key: string; warning: string }> {
  const res = await fetch(`${API_URL}/api/v1/api-keys`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ label }),
  });
  if (!res.ok) await handleError(res, "Failed to create API key");
  return res.json();
}

export async function getApiKeys(): Promise<ApiKeyInfo[]> {
  const res = await fetch(`${API_URL}/api/v1/api-keys`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to load API keys");
  return res.json();
}

export async function revokeApiKey(keyId: string) {
  const res = await fetch(`${API_URL}/api/v1/api-keys/${keyId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) await handleError(res, "Failed to revoke API key");
}

export interface Badge {
  id: string;
  label: string;
  description: string;
  earned: boolean;
}

export async function getAchievements(): Promise<{ badges: Badge[] }> {
  const res = await fetch(`${API_URL}/api/v1/achievements`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to load achievements");
  return res.json();
}

export interface RescanInfo {
  id: string;
  prediction_id: string;
  run_at: string;
  completed: boolean;
  result_summary: string | null;
}

export async function scheduleRescan(predictionId: string, runInHours: number): Promise<RescanInfo> {
  const res = await fetch(`${API_URL}/api/v1/rescan`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ prediction_id: predictionId, run_in_hours: runInHours }),
  });
  if (!res.ok) await handleError(res, "Failed to schedule rescan");
  return res.json();
}

export async function getRescans(): Promise<RescanInfo[]> {
  const res = await fetch(`${API_URL}/api/v1/rescan`, { headers: authHeaders() });
  if (!res.ok) await handleError(res, "Failed to load scheduled rescans");
  return res.json();
}

export async function cancelRescan(rescanId: string) {
  const res = await fetch(`${API_URL}/api/v1/rescan/${rescanId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!res.ok) await handleError(res, "Failed to cancel rescan");
}
