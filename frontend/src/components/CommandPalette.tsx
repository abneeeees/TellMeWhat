"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, CornerDownLeft, Film, Music, Search, X } from "lucide-react";
import { searchLogs } from "@/lib/storage";
import type { Category, GenerationLog } from "@/types/content";

interface CommandPaletteProps {
  open: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  logs: GenerationLog[];
  onClose: () => void;
  onSelectLog: (log: GenerationLog) => void;
}

export function CommandPalette({
  open,
  query,
  onQueryChange,
  logs,
  onClose,
  onSelectLog,
}: CommandPaletteProps) {
  const [categoryFilter, setCategoryFilter] = useState<"all" | Category>("all");
  const [toneFilter, setToneFilter] = useState<string>("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(open);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const availableTones = useMemo(() => {
    const seen = new Set<string>();
    for (const log of logs) {
      if (log.input.tone.trim()) seen.add(log.input.tone.trim());
    }
    return Array.from(seen);
  }, [logs]);

  const filtered = useMemo(
    () => searchLogs(logs, query, categoryFilter, toneFilter),
    [logs, query, categoryFilter, toneFilter],
  );

  useEffect(() => {
    if (open) {
      setRendered(true);
      setSelectedIndex(0);
      const t = window.setTimeout(() => setVisible(true), 10);
      const f = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => {
        window.clearTimeout(t);
        window.clearTimeout(f);
      };
    }
    setVisible(false);
    const t = window.setTimeout(() => setRendered(false), 180);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, categoryFilter, toneFilter]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector(
      `[data-index="${selectedIndex}"]`,
    ) as HTMLElement | null;
    el?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex, open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length,
        );
        return;
      }
      if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        onSelectLog(filtered[selectedIndex]);
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, filtered, selectedIndex, onClose, onSelectLog]);

  if (!rendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] transition-all duration-200 ease-out ${visible ? "bg-neutral-950/70 backdrop-blur-sm" : "bg-neutral-950/0 backdrop-blur-0"}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search saved generation logs"
        className={`w-full max-w-xl overflow-hidden rounded-lg border border-neutral-700/80 bg-neutral-900/80 shadow-2xl backdrop-blur-2xl transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${visible ? "translate-y-0 scale-100 opacity-100" : "-translate-y-2 scale-[0.98] opacity-0"}`}
      >
        <div className="flex h-12 items-center gap-2.5 border-b border-neutral-800 px-4">
          <Search className="h-4 w-4 shrink-0 text-neutral-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search saved packages"
            className="h-full w-full bg-transparent text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
              className="rounded p-1 text-neutral-500 transition-colors hover:bg-neutral-800 hover:text-neutral-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 font-mono text-[10px] text-neutral-500 transition-colors hover:text-neutral-300"
          >
            Esc
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-neutral-800 px-3 py-2">
          <div className="flex items-center gap-0.5 rounded-md border border-neutral-800 bg-neutral-950 p-0.5">
            {(["all", "music", "film"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                aria-pressed={categoryFilter === cat}
                className={`rounded px-2 py-1 text-xs font-medium capitalize transition-colors ${
                  categoryFilter === cat
                    ? "bg-neutral-800 text-neutral-100"
                    : "text-neutral-400 hover:text-neutral-300"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {availableTones.length > 0 && (
            <select
              aria-label="Filter by tone"
              value={toneFilter}
              onChange={(e) => setToneFilter(e.target.value)}
              className="ml-auto h-7 rounded-md border border-neutral-800 bg-neutral-950 px-2 text-xs text-neutral-400 focus:outline-none"
            >
              <option value="all">All tones</option>
              {availableTones.map((tone) => (
                <option key={tone} value={tone}>
                  {tone}
                </option>
              ))}
            </select>
          )}
        </div>

        <div ref={listRef} className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-2 py-10 text-center text-sm text-neutral-400">
              {logs.length === 0
                ? "No saved packages yet."
                : "No packages match this search or filter."}
            </p>
          ) : (
            filtered.map((log, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={log.id}
                  data-index={idx}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onSelectLog(log);
                    onClose();
                  }}
                  className={`group flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-all duration-150 ease-out ${
                    active
                      ? "translate-x-0.5 bg-neutral-800/90 shadow-[inset_2px_0_0_0_rgba(217,70,239,0.75)]"
                      : "hover:bg-neutral-800/50"
                  }`}
                >
                  {log.input.category === "music" ? (
                    <Music
                      className={`h-3.5 w-3.5 shrink-0 transition-colors duration-150 ${active ? "text-fuchsia-400/80" : "text-neutral-500"}`}
                    />
                  ) : (
                    <Film
                      className={`h-3.5 w-3.5 shrink-0 transition-colors duration-150 ${active ? "text-fuchsia-400/80" : "text-neutral-500"}`}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm text-neutral-200">{log.input.title}</span>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-px text-[10px] transition-colors duration-150 ${active ? "border-neutral-600 text-neutral-300" : "border-neutral-700 text-neutral-400"}`}
                      >
                        {log.input.tone}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-neutral-400">
                      {log.output.titles[0] || log.input.description}
                    </p>
                  </div>
                  <span
                    className={`flex shrink-0 items-center gap-1 text-[11px] text-neutral-400 transition-all duration-150 ${active ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0"}`}
                  >
                    Open
                    <CornerDownLeft className="h-3 w-3" />
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-neutral-800 px-3 py-2 text-[11px] text-neutral-400">
          <span className="flex items-center gap-1.5">
            <ArrowUpDown className="h-3 w-3" />
            Navigate
          </span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <CornerDownLeft className="h-3 w-3" />
              Open
            </span>
            <span className="flex items-center gap-1">
              <X className="h-3 w-3" />
              Close
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
