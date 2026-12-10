"use client";

import { useEffect, useState } from "react";
import { Download, Image as ImageIcon, Loader2, RefreshCw } from "lucide-react";
import { generateThumbnail } from "@/lib/api";
import { loadThumbnail, saveThumbnail } from "@/lib/thumbnailStore";
import type { GenerateRequest, ImageModelConfig, ThumbnailIdea } from "@/types/content";

interface ThumbnailCardProps {
  logId: string | null;
  input: GenerateRequest;
  idea: ThumbnailIdea;
  index: number;
  imageOverride?: ImageModelConfig;
}

function extensionFor(dataUrl: string): string {
  const match = /^data:image\/([a-z0-9.+-]+)/i.exec(dataUrl);
  if (!match) return "png";
  return match[1] === "jpeg" ? "jpg" : match[1];
}

export function ThumbnailCard({ logId, input, idea, index, imageOverride }: ThumbnailCardProps) {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setImage(null);
    setError(null);

    if (!logId) return;
    void loadThumbnail(logId, index).then((stored) => {
      if (!cancelled && stored) setImage(stored);
    });

    return () => {
      cancelled = true;
    };
  }, [logId, index]);

  async function handleGenerate() {
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const generated = await generateThumbnail({
        input,
        idea,
        ...(imageOverride ? { image_model: imageOverride } : {}),
      });
      setImage(generated.image);
      if (logId) void saveThumbnail(logId, index, generated.image);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate this thumbnail.");
    } finally {
      setLoading(false);
    }
  }

  const aspectLabel = `thumbnail ${index + 1}: ${idea.text_overlay}`;

  return (
    <div className="min-w-0">
      {image ? (
        <div className="relative overflow-hidden rounded-md border border-neutral-800 bg-neutral-950">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={`16:9 thumbnail preview for ${aspectLabel}`}
            className="aspect-video w-full object-cover"
          />
          <div className="absolute right-1.5 top-1.5 flex items-center gap-0.5 rounded-md border border-neutral-700 bg-neutral-900/95 p-0.5">
            <a
              href={image}
              download={`thumbnail-${index + 1}.${extensionFor(image)}`}
              aria-label={`Download ${aspectLabel}`}
              title="Download"
              className="inline-flex h-7 w-7 items-center justify-center rounded text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
            >
              <Download className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              aria-label={`Regenerate ${aspectLabel}`}
              title="Regenerate"
              className="inline-flex h-7 w-7 items-center justify-center rounded text-neutral-300 transition-colors hover:bg-neutral-800 hover:text-neutral-100 disabled:text-neutral-500"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-neutral-950/60">
              <Loader2 className="h-5 w-5 animate-spin text-neutral-200" />
              <span className="sr-only">Generating thumbnail</span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex aspect-video flex-col items-center justify-center gap-2.5 rounded-md border border-dashed border-neutral-800 bg-neutral-950/60 px-3 py-4 text-center">
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin text-neutral-400" />
          ) : (
            <ImageIcon className="h-5 w-5 text-neutral-600" />
          )}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            aria-label={`Generate a 16:9 image for ${aspectLabel}`}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-neutral-700 bg-neutral-900 px-2.5 text-xs font-medium text-neutral-200 transition-colors hover:border-neutral-600 hover:bg-neutral-800 disabled:text-neutral-500"
          >
            {loading ? "Generating…" : "Generate 16:9"}
          </button>
          <span className="text-[10px] text-neutral-500">AI thumbnail</span>
        </div>
      )}

      <div className="mt-2.5 flex items-baseline gap-1.5">
        <span className="font-mono text-[11px] tabular-nums text-neutral-500">{index + 1}</span>
        <p className="min-w-0 flex-1 text-sm font-medium text-neutral-100">{idea.text_overlay}</p>
      </div>
      <p className="mt-1 text-xs leading-5 text-neutral-400">{idea.visual_concept}</p>
      {error && (
        <p
          role="alert"
          title={error}
          className="mt-2 line-clamp-3 text-[11px] leading-4 text-rose-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}
