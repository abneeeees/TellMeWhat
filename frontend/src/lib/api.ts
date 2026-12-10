import type {
  GenerateRequest,
  GenerateResponse,
  HealthStatus,
  ThumbnailRequest,
  ThumbnailResponse,
} from "@/types/content";

// Default to same-origin so Vercel rewrites /api/* to the backend service.
// For local dev without rewrites, set NEXT_PUBLIC_API_URL=http://localhost:8000.
const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

async function parseErrorDetail(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: unknown };
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail) && body.detail.length > 0) {
      const first = body.detail[0] as { msg?: string };
      if (first?.msg) return first.msg;
    }
  } catch {
    // Ignore non-JSON error responses
  }
  return `Request failed (${res.status})`;
}

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_BASE}/api/health`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }
  return (await res.json()) as HealthStatus;
}

export async function generateContent(payload: GenerateRequest): Promise<GenerateResponse> {
  const res = await fetch(`${API_BASE}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }
  return (await res.json()) as GenerateResponse;
}

export async function generateThumbnail(payload: ThumbnailRequest): Promise<ThumbnailResponse> {
  const res = await fetch(`${API_BASE}/api/thumbnails`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }
  return (await res.json()) as ThumbnailResponse;
}
