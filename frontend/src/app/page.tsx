"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { CommandPalette } from "@/components/CommandPalette";
import { GeneratorForm } from "@/components/GeneratorForm";
import { HeaderSearch } from "@/components/HeaderSearch";
import { HistorySidebar } from "@/components/HistorySidebar";
import { ModelSettings } from "@/components/ModelSettings";
import { ResultsPanel } from "@/components/ResultsPanel";
import { fetchHealth, generateContent } from "@/lib/api";
import { clearAllLogs, deleteLog, loadLogs, saveLog } from "@/lib/storage";
import { clearThumbnails, deleteThumbnailsForLog } from "@/lib/thumbnailStore";
import {
  DEFAULT_MODEL_CONFIG,
  buildTextOverride,
  loadModelConfig,
  saveModelConfig,
  type ModelConfig,
} from "@/lib/modelConfig";
import type {
  GenerateRequest,
  GenerateResponse,
  GenerationLog,
  HealthStatus,
} from "@/types/content";
import { Reveal } from "@/components/Reveal";

const DEFAULT_FORM: GenerateRequest = {
  category: "music",
  title: "",
  description: "",
  tone: "Cinematic",
};

export default function HomePage() {
  const [form, setForm] = useState<GenerateRequest>(DEFAULT_FORM);
  const [activeInput, setActiveInput] = useState<GenerateRequest | null>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [activeLogId, setActiveLogId] = useState<string | null>(null);

  const [logs, setLogs] = useState<GenerationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [modelConfig, setModelConfig] = useState<ModelConfig>(DEFAULT_MODEL_CONFIG);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setLogs(loadLogs());
    setModelConfig(loadModelConfig());
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    function handleGlobalShortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleGlobalShortcut);
    return () => window.removeEventListener("keydown", handleGlobalShortcut);
  }, []);

  const handleGenerate = useCallback(async () => {
    setLoading(true);
    setError(null);
    const textOverride = buildTextOverride(modelConfig);
    const request: GenerateRequest = {
      category: form.category,
      title: form.title.trim(),
      description: form.description.trim(),
      tone: form.tone.trim(),
      ...(textOverride ? { text_model: textOverride } : {}),
    };
    const snapshot: GenerateRequest = {
      category: request.category,
      title: request.title,
      description: request.description,
      tone: request.tone,
    };

    try {
      const generated = await generateContent(request);
      setActiveInput(snapshot);
      setResult(generated);
      const updated = saveLog(snapshot, generated);
      setLogs(updated);
      setActiveLogId(updated[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong generating content.");
    } finally {
      setLoading(false);
    }
  }, [form, modelConfig]);

  const handleSelectLog = useCallback((log: GenerationLog) => {
    setForm(log.input);
    setActiveInput(log.input);
    setResult(log.output);
    setActiveLogId(log.id);
    setError(null);
  }, []);

  const handleDeleteLog = useCallback(
    (id: string) => {
      const updated = deleteLog(id);
      setLogs(updated);
      void deleteThumbnailsForLog(id);
      if (activeLogId === id) {
        setActiveLogId(null);
      }
    },
    [activeLogId],
  );

  const handleClearAll = useCallback(() => {
    setLogs(clearAllLogs());
    setActiveLogId(null);
    void clearThumbnails();
  }, []);

  return (
    <div className="min-h-dvh">
      <HeaderSearch
        query={searchQuery}
        onOpenPalette={(initialQuery) => {
          if (typeof initialQuery === "string") setSearchQuery(initialQuery);
          setPaletteOpen(true);
        }}
        logsCount={logs.length}
        health={health}
        modelConfig={modelConfig}
      />

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        <Reveal>
          <div className="flex flex-col gap-4 border-b border-neutral-800/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-neutral-100 sm:text-3xl">
                Turn an idea into a ready-to-publish package
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-400">
                Generate titles, descriptions, tags, hooks, and thumbnail direction for Music or
                Film content.
              </p>
            </div>
          </div>
        </Reveal>
        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-md border border-rose-900/60 bg-rose-950/30 px-3 py-2.5 motion-safe:animate-[fade-up_220ms_ease-out]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-rose-200">Generation failed</p>
              <p className="mt-0.5 break-words text-xs leading-5 text-rose-300/80">{error}</p>
            </div>
          </div>
        )}
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-5 lg:sticky lg:top-20">
            <Reveal delay={40}>
              <ModelSettings
                value={modelConfig}
                onChange={(next) => {
                  setModelConfig(next);
                  saveModelConfig(next);
                }}
              />
            </Reveal>
            <Reveal delay={90}>
              <GeneratorForm
                value={form}
                onChange={setForm}
                onSubmit={handleGenerate}
                loading={loading}
              />
            </Reveal>
          </div>

          <div className="space-y-5">
            <Reveal delay={130}>
              <ResultsPanel
                logId={activeLogId}
                input={activeInput}
                output={result}
                loading={loading}
                modelConfig={modelConfig}
              />
            </Reveal>
            <Reveal delay={170}>
              <HistorySidebar
                logs={logs}
                activeLogId={activeLogId}
                onSelect={handleSelectLog}
                onDelete={handleDeleteLog}
                onClearAll={handleClearAll}
              />
            </Reveal>
          </div>
        </div>{" "}
      </main>

      <CommandPalette
        open={paletteOpen}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        logs={logs}
        onClose={() => setPaletteOpen(false)}
        onSelectLog={handleSelectLog}
      />
    </div>
  );
}
