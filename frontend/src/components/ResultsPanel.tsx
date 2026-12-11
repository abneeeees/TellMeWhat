"use client";

import {
  FilePlus2,
  FileText,
  Film,
  Hash,
  Image as ImageIcon,
  List,
  MessageSquare,
  Music,
  Tag,
  Users,
  Video,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { ThumbnailCard } from "@/components/ThumbnailCard";
import { formatEverythingForCopy } from "@/lib/clipboard";
import { buildImageOverride, type ModelConfig } from "@/lib/modelConfig";
import type { GenerateRequest, GenerateResponse } from "@/types/content";

interface ResultsPanelProps {
  logId: string | null;
  input: GenerateRequest | null;
  output: GenerateResponse | null;
  loading: boolean;
  modelConfig: ModelConfig;
}

function SectionHeader({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-sm font-medium text-neutral-200">
        <Icon className="h-4 w-4 text-neutral-500" />
        {title}
      </h3>
      {children}
    </div>
  );
}

export function ResultsPanel({ logId, input, output, loading, modelConfig }: ResultsPanelProps) {
  const imageOverride = buildImageOverride(modelConfig);
  const [transitionKey, setTransitionKey] = useState(0);

  useEffect(() => {
    if (!output) return;
    setTransitionKey((k) => k + 1);
  }, [logId, output]);
  if (loading) {
    return (
      <div
        role="status"
        className="overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900/40"
      >
        <span className="sr-only">Generating package</span>
        <div className="animate-pulse">
          <div className="border-b border-neutral-800 p-5">
            <div className="h-3 w-20 rounded bg-neutral-800" />
            <div className="mt-3 h-6 w-56 rounded bg-neutral-800" />
            <div className="mt-2 h-3 w-32 rounded bg-neutral-800" />
          </div>
          <div className="space-y-4 p-5">
            <div className="h-4 w-40 rounded bg-neutral-800" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-4 rounded bg-neutral-800/70" />
            ))}
            <div className="h-24 rounded bg-neutral-800/70" />
          </div>
        </div>
      </div>
    );
  }

  if (!output || !input) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-lg border border-dashed border-neutral-800 px-6 py-16 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 text-neutral-500">
          <FilePlus2 className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-sm font-semibold text-neutral-200">No package selected</h2>
        <p className="mt-1 max-w-sm text-sm leading-6 text-neutral-400">
          Generate a package or open one from history to see titles, description, tags, and
          thumbnail direction.
        </p>
      </div>
    );
  }

  const fullBundle = formatEverythingForCopy(input, output);
  const hashtagsJoined = output.hashtags.join(" ");
  const seoTagsJoined = output.seo_tags.join(", ");
  const CategoryIcon = input.category === "music" ? Music : Film;

  return (
    <div
      key={transitionKey}
      className="divide-y divide-neutral-800 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900/40 motion-safe:animate-[soft-pop_260ms_cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            <span className="inline-flex items-center gap-1.5">
              <CategoryIcon className="h-3.5 w-3.5 text-neutral-500" />
              {input.category === "music" ? "Music" : "Film"}
            </span>
            <span aria-hidden="true" className="text-neutral-500">
              ·
            </span>
            <span>{input.tone}</span>
          </div>
          <h2 className="mt-1 truncate text-lg font-semibold tracking-tight text-neutral-100">
            {input.title}
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            {output.provider} · {output.model}
          </p>
        </div>

        <CopyButton
          text={fullBundle}
          label="Copy everything"
          copiedLabel="Copied"
          ariaLabel="Copy full package"
          size="md"
          variant="solid"
        />
      </div>

      <section className="p-5">
        <SectionHeader icon={Video} title="Titles">
          <CopyButton
            text={output.titles.join("\n")}
            label="Copy all"
            ariaLabel="Copy all titles"
          />
        </SectionHeader>
        <div className="divide-y divide-neutral-800/70">
          {output.titles.map((title, idx) => (
            <div key={`${idx}-${title}`} className="flex items-center gap-3 py-2">
              <span className="w-4 shrink-0 font-mono text-[11px] tabular-nums text-neutral-500">
                {idx + 1}
              </span>
              <span className="flex-1 text-sm leading-5 text-neutral-300">{title}</span>
              <CopyButton
                text={title}
                label={`Copy title ${idx + 1}`}
                iconOnly
                className="text-neutral-500 hover:text-neutral-200"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="p-5">
        <SectionHeader icon={FileText} title="Description">
          <CopyButton text={output.description} label="Copy" ariaLabel="Copy description" />
        </SectionHeader>
        <pre className="whitespace-pre-wrap rounded-md border border-neutral-800 bg-neutral-950/60 p-3.5 font-sans text-sm leading-6 text-neutral-300">
          {output.description}
        </pre>
      </section>

      <div className="divide-y divide-neutral-800 md:grid md:grid-cols-2 md:divide-x md:divide-y-0">
        <section className="p-5">
          <SectionHeader icon={Hash} title="Hashtags">
            <CopyButton text={hashtagsJoined} label="Copy" ariaLabel="Copy hashtags" />
          </SectionHeader>
          <div className="flex flex-wrap gap-1.5">
            {output.hashtags.map((tag) => (
              <span
                key={tag}
                className="rounded border border-neutral-800 bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-neutral-300"
              >
                {tag}
              </span>
            ))}
          </div>
        </section>

        <section className="p-5">
          <SectionHeader icon={Tag} title="SEO tags">
            <CopyButton text={seoTagsJoined} label="Copy" ariaLabel="Copy SEO tags" />
          </SectionHeader>
          <div className="flex flex-wrap gap-1.5">
            {output.seo_tags.map((tag) => (
              <span
                key={tag}
                className="rounded border border-neutral-800 px-2 py-0.5 text-[11px] text-neutral-400"
              >
                {tag}
              </span>
            ))}
          </div>
        </section>
      </div>

      <section className="p-5">
        <SectionHeader icon={ImageIcon} title="Thumbnails">
          <CopyButton
            text={output.thumbnail_ideas
              .map((t, i) => `${i + 1}. [${t.text_overlay}] — ${t.visual_concept}`)
              .join("\n")}
            label="Copy"
            ariaLabel="Copy thumbnail direction"
          />
        </SectionHeader>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {output.thumbnail_ideas.map((idea, index) => (
            <ThumbnailCard
              key={`${logId ?? "draft"}-${index}-${idea.text_overlay}`}
              logId={logId}
              input={input}
              idea={idea}
              index={index}
              imageOverride={imageOverride}
            />
          ))}
        </div>
      </section>

      <div className="divide-y divide-neutral-800 md:grid md:grid-cols-2 md:divide-x md:divide-y-0">
        <section className="p-5">
          <SectionHeader icon={Zap} title="Opening hook">
            <CopyButton text={output.opening_hook} label="Copy" ariaLabel="Copy opening hook" />
          </SectionHeader>
          <p className="text-sm leading-6 text-neutral-300">{output.opening_hook}</p>
        </section>

        <section className="p-5">
          <SectionHeader icon={MessageSquare} title="Pinned comment">
            <CopyButton text={output.pinned_comment} label="Copy" ariaLabel="Copy pinned comment" />
          </SectionHeader>
          <p className="text-sm leading-6 text-neutral-300">{output.pinned_comment}</p>
        </section>
      </div>

      <div className="divide-y divide-neutral-800 md:grid md:grid-cols-2 md:divide-x md:divide-y-0">
        <section className="p-5">
          <SectionHeader icon={Users} title="Target audience">
            <CopyButton
              text={output.target_audience}
              label="Copy"
              ariaLabel="Copy target audience"
            />
          </SectionHeader>
          <p className="text-sm leading-6 text-neutral-300">{output.target_audience}</p>
        </section>

        <section className="p-5">
          <SectionHeader icon={List} title="Content angles">
            <CopyButton
              text={output.content_angles.map((a) => `- ${a}`).join("\n")}
              label="Copy"
              ariaLabel="Copy content angles"
            />
          </SectionHeader>
          <ul className="space-y-1.5">
            {output.content_angles.map((angle) => (
              <li key={angle} className="flex gap-2 text-sm leading-6 text-neutral-300">
                <span aria-hidden="true" className="text-neutral-600">
                  –
                </span>
                <span>{angle}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
