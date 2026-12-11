"use client";

import { Film, Music, Trash2 } from "lucide-react";
import type { GenerationLog } from "@/types/content";

interface HistorySidebarProps {
  logs: GenerationLog[];
  activeLogId: string | null;
  onSelect: (log: GenerationLog) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function HistorySidebar({
  logs,
  activeLogId,
  onSelect,
  onDelete,
  onClearAll,
}: HistorySidebarProps) {
  return (
    <aside className="overflow-hidden rounded-lg border border-neutral-800/80 bg-neutral-900/35 backdrop-blur-xl shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
      <div className="flex items-center justify-between gap-3 border-b border-neutral-800 px-5 py-3">
        <h2 className="text-sm font-semibold text-neutral-100">
          History
          <span className="ml-1.5 font-normal text-neutral-400">{logs.length}</span>
        </h2>
        {logs.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-neutral-400 transition-colors hover:text-rose-400"
          >
            Clear all
          </button>
        )}
      </div>

      {logs.length === 0 ? (
        <p className="px-5 py-6 text-xs leading-5 text-neutral-400">
          Generated packages are saved in this browser and will appear here.
        </p>
      ) : (
        <div className="max-h-[360px] space-y-0.5 overflow-y-auto p-2">
          {logs.map((log) => {
            const isActive = log.id === activeLogId;
            return (
              <div
                key={log.id}
                className={`group flex items-center gap-1 rounded-md pr-1 transition-all duration-200 ease-out ${
                  isActive
                    ? "bg-neutral-800/70 shadow-[inset_2px_0_0_0_rgba(217,70,239,0.7)]"
                    : "hover:translate-x-0.5 hover:bg-neutral-900/80"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(log)}
                  aria-current={isActive ? "true" : undefined}
                  className="flex min-w-0 flex-1 items-start gap-2.5 px-2.5 py-2 text-left"
                >
                  {log.input.category === "music" ? (
                    <Music
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 transition-colors duration-200 ${isActive ? "text-fuchsia-400/80" : "text-neutral-500 group-hover:text-neutral-400"}`}
                    />
                  ) : (
                    <Film
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 transition-colors duration-200 ${isActive ? "text-fuchsia-400/80" : "text-neutral-500 group-hover:text-neutral-400"}`}
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-sm ${
                        isActive ? "text-neutral-100" : "text-neutral-300"
                      }`}
                    >
                      {log.input.title}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-neutral-400">
                      <span className="truncate">{log.input.tone}</span>
                      <span aria-hidden="true" className="text-neutral-500">
                        ·
                      </span>
                      <span className="shrink-0">
                        {new Date(log.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(log.id)}
                  aria-label={`Delete ${log.input.title}`}
                  className="rounded p-1.5 text-neutral-500 transition-colors hover:bg-neutral-800 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
