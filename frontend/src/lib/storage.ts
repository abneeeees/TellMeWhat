import type { Category, GenerateRequest, GenerateResponse, GenerationLog } from "@/types/content";

const STORAGE_KEY = "ideamachine.logs.v1";
const MAX_LOGS = 100;

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadLogs(): GenerationLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as GenerationLog[]) : [];
  } catch {
    return [];
  }
}

function persistLogs(logs: GenerationLog[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function saveLog(input: GenerateRequest, output: GenerateResponse): GenerationLog[] {
  const entry: GenerationLog = {
    id: createId(),
    createdAt: new Date().toISOString(),
    input,
    output,
  };
  const updated = [entry, ...loadLogs()].slice(0, MAX_LOGS);
  persistLogs(updated);
  return updated;
}

export function deleteLog(id: string): GenerationLog[] {
  const updated = loadLogs().filter((item) => item.id !== id);
  persistLogs(updated);
  return updated;
}

export function clearAllLogs(): GenerationLog[] {
  persistLogs([]);
  return [];
}

export function searchLogs(
  logs: GenerationLog[],
  query: string,
  categoryFilter: "all" | Category = "all",
  toneFilter = "all",
): GenerationLog[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return logs.filter((log) => {
    if (categoryFilter !== "all" && log.input.category !== categoryFilter) {
      return false;
    }
    if (toneFilter !== "all" && log.input.tone.toLowerCase() !== toneFilter.toLowerCase()) {
      return false;
    }
    if (tokens.length === 0) return true;

    const haystack = [
      log.input.category,
      log.input.title,
      log.input.description,
      log.input.tone,
      ...log.output.titles,
      ...log.output.hashtags,
      ...log.output.seo_tags,
      log.output.target_audience,
    ]
      .join(" ")
      .toLowerCase();

    return tokens.every((token) => haystack.includes(token));
  });
}
