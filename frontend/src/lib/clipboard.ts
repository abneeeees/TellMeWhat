import type { GenerateRequest, GenerateResponse } from "@/types/content";

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy execCommand fallback
  }

  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  return ok;
}

export function formatEverythingForCopy(input: GenerateRequest, output: GenerateResponse): string {
  const titlesBlock = output.titles.map((title, idx) => `${idx + 1}. ${title}`).join("\n");

  const thumbnailsBlock = output.thumbnail_ideas
    .map((idea, idx) => `${idx + 1}. [${idea.text_overlay}] — ${idea.visual_concept}`)
    .join("\n");

  const anglesBlock = output.content_angles.map((angle) => `- ${angle}`).join("\n");

  return [
    `=== ${input.category.toUpperCase()}: ${input.title} (Tone: ${input.tone}) ===`,
    "",
    "YOUTUBE TITLES:",
    titlesBlock,
    "",
    "YOUTUBE DESCRIPTION:",
    output.description,
    "",
    "HASHTAGS:",
    output.hashtags.join(" "),
    "",
    "SEO VIDEO TAGS:",
    output.seo_tags.join(", "),
    "",
    "THUMBNAIL IDEAS:",
    thumbnailsBlock,
    "",
    "OPENING HOOK (FIRST 5-10s):",
    output.opening_hook,
    "",
    "PINNED COMMENT IDEA:",
    output.pinned_comment,
    "",
    "TARGET AUDIENCE:",
    output.target_audience,
    "",
    "CONTENT ANGLES:",
    anglesBlock,
  ].join("\n");
}
