"use client";

import { Film, Loader2, Music, Sparkles } from "lucide-react";
import type { Category, GenerateRequest } from "@/types/content";

const TONE_PRESETS = [
  "Cinematic",
  "Hype / Viral",
  "Chill / Lo-fi",
  "Deep Dive",
  "Nostalgic",
  "Dark / Moody",
  "Humorous",
];

const SAMPLES: Record<Category, Omit<GenerateRequest, "category">> = {
  music: {
    title: "Midnight Skyline",
    description:
      "A moody synthwave track with analog basslines and nostalgic 80s arpeggios, built for late-night drives through neon-lit streets.",
    tone: "Cinematic",
  },
  film: {
    title: "Dune: Part Two",
    description:
      "A spoiler-light video essay examining how sound design, scale, and framing turn desert silence into overwhelming tension.",
    tone: "Deep Dive",
  },
};

interface GeneratorFormProps {
  value: GenerateRequest;
  onChange: (next: GenerateRequest) => void;
  onSubmit: () => void;
  loading: boolean;
}

function StepHeading({ title }: { title: string }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h3 className="text-sm font-medium text-neutral-200">{title}</h3>
    </div>
  );
}

export function GeneratorForm({ value, onChange, onSubmit, loading }: GeneratorFormProps) {
  const isCustomTone = !TONE_PRESETS.includes(value.tone) && value.tone.length > 0;
  const canSubmit =
    !loading &&
    value.title.trim().length > 0 &&
    value.description.trim().length > 0 &&
    value.tone.trim().length > 0;

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (canSubmit) onSubmit();
  }

  function applySample() {
    const sample = SAMPLES[value.category];
    onChange({ category: value.category, ...sample });
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900/40"
    >
      <div className="flex items-center justify-between gap-3 border-b border-neutral-800 px-5 py-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-100">New package</h2>
          <p className="mt-0.5 text-xs text-neutral-400">One video, music or film.</p>
        </div>
        <button
          type="button"
          onClick={applySample}
          className="text-xs font-medium text-neutral-400 underline-offset-4 transition-colors hover:text-neutral-100 hover:underline"
        >
          Use example
        </button>
      </div>

      <div className="space-y-5 p-5">
        <div>
          <StepHeading title="Category" />
          <div className="grid grid-cols-2 gap-1 rounded-md border border-neutral-800 bg-neutral-950 p-1">
            {(
              [
                ["music", Music, "Music"],
                ["film", Film, "Film"],
              ] as const
            ).map(([cat, Icon, label]) => {
              const active = value.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChange({ ...value, category: cat })}
                  aria-pressed={active}
                  className={`flex items-center justify-center gap-2 rounded px-3 py-1.5 text-sm font-medium transition-all duration-200 ease-out ${
                    active
                      ? "bg-neutral-800 text-neutral-100"
                      : "text-neutral-400 hover:text-neutral-200"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 transition-transform duration-200 ${active ? "scale-110" : ""}`}
                  />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <StepHeading title="Topic" />
          <div>
            <label htmlFor="topic-title" className="mb-1.5 block text-xs text-neutral-400">
              {value.category === "music" ? "Song or track name" : "Film or video topic"}
            </label>
            <input
              id="topic-title"
              type="text"
              maxLength={120}
              value={value.title}
              onChange={(e) => onChange({ ...value, title: e.target.value })}
              placeholder={
                value.category === "music"
                  ? "e.g., Midnight Skyline (Synthwave Remix)"
                  : "e.g., Interstellar Docking Scene Breakdown"
              }
              className="h-9 w-full rounded-md border border-neutral-800 bg-neutral-950 px-3 text-sm text-neutral-100 placeholder:text-neutral-500 transition-colors focus:border-neutral-600 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <label htmlFor="topic-description" className="text-xs text-neutral-400">
                Short description
              </label>
              <span className="font-mono text-[11px] tabular-nums text-neutral-400">
                {value.description.length}/600
              </span>
            </div>
            <textarea
              id="topic-description"
              rows={3}
              maxLength={600}
              value={value.description}
              onChange={(e) => onChange({ ...value, description: e.target.value })}
              placeholder={
                value.category === "music"
                  ? "Genre, mood, instruments, or the story behind the track."
                  : "Premise, format, key themes, or the standout scene."
              }
              className="w-full resize-y rounded-md border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm leading-5 text-neutral-100 placeholder:text-neutral-500 transition-colors focus:border-neutral-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <StepHeading title="Tone" />
          <div className="flex flex-wrap gap-1.5">
            {TONE_PRESETS.map((preset) => {
              const active = value.tone === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange({ ...value, tone: preset })}
                  aria-pressed={active}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-all duration-200 ease-out ${
                    active
                      ? "scale-[1.02] border-neutral-600 bg-neutral-800 text-neutral-100"
                      : "border-neutral-800 bg-transparent text-neutral-400 hover:-translate-y-px hover:border-neutral-700 hover:text-neutral-200"
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            maxLength={80}
            value={isCustomTone ? value.tone : ""}
            onChange={(e) =>
              onChange({
                ...value,
                tone: e.target.value || "Cinematic",
              })
            }
            placeholder="Or describe a custom tone"
            aria-label="Custom tone"
            className="mt-2 h-8 w-full rounded-md border border-neutral-800 bg-neutral-950 px-2.5 text-xs text-neutral-100 placeholder:text-neutral-500 transition-colors focus:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20"
          />
        </div>

        <div className="space-y-2.5 border-t border-neutral-800 pt-4">
          <StepHeading title="Generate" />
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-fuchsia-500 px-4 text-sm font-semibold text-neutral-950 transition-all duration-200 hover:-translate-y-px hover:bg-fuchsia-400 active:translate-y-0 disabled:translate-y-0 disabled:bg-neutral-800 disabled:text-neutral-500 disabled:shadow-none"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate package
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
