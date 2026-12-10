"use client";

import { Search, Sparkles } from "lucide-react";
import type { HealthStatus } from "@/types/content";

interface HeaderSearchProps {
  query: string;
  onOpenPalette: (initialQuery?: string) => void;
  logsCount: number;
  health: HealthStatus | null;
}

export function HeaderSearch({ query, onOpenPalette, logsCount, health }: HeaderSearchProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-800 bg-neutral-950">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 text-amber-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="hidden leading-tight sm:block">
            <h1 className="text-sm font-semibold tracking-tight text-neutral-100">IdeaMachine</h1>
            <p className="text-[11px] text-neutral-400">Music &amp; film packaging</p>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 justify-center">
          <button
            type="button"
            onClick={() => onOpenPalette(query)}
            className="flex h-8 w-full max-w-sm items-center gap-2 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 text-left text-sm text-neutral-400 transition-colors hover:border-neutral-700 hover:bg-neutral-800/70 hover:text-neutral-300"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
            <span className="flex-1 truncate">
              {query ||
                (logsCount > 0
                  ? `Search ${logsCount} saved package${logsCount === 1 ? "" : "s"}`
                  : "Search saved packages")}
            </span>
            <kbd className="hidden h-5 items-center rounded border border-neutral-800 bg-neutral-950 px-1.5 font-mono text-[10px] text-neutral-400 sm:inline-flex">
              ⌘K
            </kbd>
          </button>
        </div>

        <div className="hidden shrink-0 items-center md:flex">
          {health ? (
            <span
              className="inline-flex max-w-[200px] items-center gap-1.5 text-xs"
              title={
                health.configured
                  ? `Connected to ${health.provider} (${health.model})`
                  : `Missing API key for ${health.provider} in backend/.env`
              }
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  health.configured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span
                className={`truncate ${health.configured ? "text-neutral-400" : "text-amber-400"}`}
              >
                {health.configured
                  ? `${health.provider} · ${health.model}`
                  : `${health.provider} key missing`}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-neutral-400">
              <span className="h-1.5 w-1.5 rounded-full bg-neutral-500" />
              Backend offline
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
