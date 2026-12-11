"use client";

import { Search } from "lucide-react";
import type { HealthStatus } from "@/types/content";
import type { ModelConfig } from "@/lib/modelConfig";
import { TEXT_MODELS } from "@/lib/modelConfig";
import { BrandMark } from "@/components/BrandMark";

interface HeaderSearchProps {
  query: string;
  onOpenPalette: (initialQuery?: string) => void;
  logsCount: number;
  health: HealthStatus | null;
  modelConfig: ModelConfig;
}

function describeActiveText(
  config: ModelConfig,
  health: HealthStatus | null,
): { label: string; tone: "ok" | "warn" | "muted" } {
  if (config.text.provider === "server") {
    if (!health) return { label: "Backend offline", tone: "muted" };
    if (!health.configured) return { label: `${health.provider} key missing`, tone: "warn" };
    return { label: `${health.provider} · ${health.model} (server)`, tone: "ok" };
  }
  const provider = config.text.provider;
  const options = TEXT_MODELS[provider];
  const model = config.text.model || options[0]?.id || "model";
  const hasKey = Boolean(config.text.apiKey.trim());
  return {
    label: `${provider} · ${model}${hasKey ? "" : " (key missing)"}`,
    tone: hasKey ? "ok" : "warn",
  };
}

export function HeaderSearch({
  query,
  onOpenPalette,
  logsCount,
  health,
  modelConfig,
}: HeaderSearchProps) {
  const active = describeActiveText(modelConfig, health);
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-800/80 bg-neutral-950/70 backdrop-blur-xl supports-[backdrop-filter]:bg-neutral-950/55">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="rounded-[10px] shadow-[0_0_24px_-10px_rgba(217,70,239,0.75)] ring-1 ring-white/10">
            <BrandMark className="h-8 w-8" />
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-[15px] font-semibold tracking-tight text-neutral-100">TellMeWhat?</p>
            <p className="text-[10px] text-neutral-500">Video & music content packages</p>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 justify-center">
          <button
            type="button"
            onClick={() => onOpenPalette(query)}
            className="flex h-8 w-full max-w-sm items-center gap-2 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 text-left text-sm text-neutral-400 transition-colors hover:border-neutral-700 hover:bg-neutral-800/70 hover:text-neutral-300"
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-neutral-500 transition-colors duration-200 group-hover:text-neutral-400" />
            <span className="flex-1 truncate">
              {query ||
                (logsCount > 0
                  ? `Search ${logsCount} saved package${logsCount === 1 ? "" : "s"}`
                  : "Search saved packages")}
            </span>
            <kbd className="hidden h-5 items-center rounded border border-neutral-800 bg-neutral-950 px-1.5 font-mono text-[10px] text-neutral-400 sm:inline-flex">
              ctrl + K
            </kbd>
          </button>
        </div>

        <div className="hidden shrink-0 items-center md:flex">
          <span className="inline-flex max-w-64 items-center gap-1.5 text-xs" title={active.label}>
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                active.tone === "ok"
                  ? "bg-emerald-500"
                  : active.tone === "warn"
                    ? "bg-fuchsia-500"
                    : "bg-neutral-500"
              }`}
            />
            <span
              className={`truncate ${active.tone === "warn" ? "text-fuchsia-400" : "text-neutral-400"}`}
            >
              {active.label}
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
