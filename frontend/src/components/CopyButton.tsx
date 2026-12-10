"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyToClipboard } from "@/lib/clipboard";

type CopyButtonVariant = "ghost" | "outline" | "solid";

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  size?: "sm" | "md";
  variant?: CopyButtonVariant;
  iconOnly?: boolean;
  ariaLabel?: string;
}

const VARIANTS: Record<CopyButtonVariant, string> = {
  ghost: "text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100",
  outline:
    "border border-neutral-700 bg-neutral-900 text-neutral-200 hover:border-neutral-600 hover:bg-neutral-800",
  solid: "bg-neutral-100 text-neutral-950 hover:bg-white",
};

const SIZES = {
  sm: "h-7 gap-1.5 px-2 text-xs",
  md: "h-9 gap-2 px-3 text-sm",
};

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  className = "",
  size = "sm",
  variant = "ghost",
  iconOnly = false,
  ariaLabel,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const ok = await copyToClipboard(text);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const displayLabel = copied ? copiedLabel : label;
  const accessibleLabel = copied ? copiedLabel : (ariaLabel ?? label);
  const tone =
    copied && variant !== "solid" ? "text-emerald-400 hover:text-emerald-300" : VARIANTS[variant];

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={accessibleLabel}
      title={iconOnly ? accessibleLabel : undefined}
      className={`inline-flex shrink-0 items-center justify-center rounded-md font-medium transition-colors ${tone} ${
        iconOnly ? (size === "md" ? "h-9 w-9" : "h-7 w-7") : SIZES[size]
      } ${className}`}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {!iconOnly && <span>{displayLabel}</span>}
    </button>
  );
}
