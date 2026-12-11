"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Cpu, Image as ImageIcon, KeyRound } from "lucide-react";
import {
  DEFAULT_MODEL_CONFIG,
  IMAGE_MODELS,
  TEXT_MODELS,
  saveModelConfig,
  type ModelConfig,
} from "@/lib/modelConfig";

interface ModelSettingsProps {
  value: ModelConfig;
  onChange: (next: ModelConfig) => void;
}

function TierBadge({ tier }: { tier: "free" | "paid" }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
        tier === "free"
          ? "border border-emerald-900/60 bg-emerald-950/40 text-emerald-300"
          : "border border-fuchsia-900/60 bg-fuchsia-950/30 text-fuchsia-300"
      }`}
    >
      {tier}
    </span>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-1 block text-[11px] text-neutral-400">{children}</label>;
}

const inputCls =
  "h-8 w-full rounded-md border border-neutral-800 bg-neutral-950 px-2.5 text-xs text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-fuchsia-500/20";

export function ModelSettings({ value, onChange }: ModelSettingsProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ModelConfig>(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const textProvider = draft.text.provider;
  const imageProvider = draft.image.provider;

  const textOptions = textProvider === "server" ? [] : TEXT_MODELS[textProvider];
  const selectedText = textOptions.find((m) => m.id === draft.text.model) ?? textOptions[0];
  const selectedImage = IMAGE_MODELS.find((m) => m.id === draft.image.model) ?? IMAGE_MODELS[0];

  function setText(patch: Partial<ModelConfig["text"]>) {
    setDraft((d) => ({ ...d, text: { ...d.text, ...patch } }));
  }
  function setImage(patch: Partial<ModelConfig["image"]>) {
    setDraft((d) => ({ ...d, image: { ...d.image, ...patch } }));
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(value);

  function apply() {
    saveModelConfig(draft);
    onChange(draft);
    window.location.reload();
  }

  return (
    <div className="overflow-hidden rounded-lg border border-neutral-800/80 bg-neutral-900/35 backdrop-blur-xl shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors duration-200 hover:bg-neutral-900/60"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2">
          <Cpu
            className={`h-4 w-4 transition-colors duration-200 ${open ? "text-fuchsia-400" : "text-neutral-500"}`}
          />
          <div>
            <p className="text-sm font-medium text-neutral-200">Models & API keys</p>
            <p className="mt-0.5 text-[11px] text-neutral-500">
              {textProvider === "server" ? "Server default (free)" : `Your ${textProvider} key`} ·{" "}
              {imageProvider === "server" ? "Server image (free)" : "Your Cloudflare key"}
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-neutral-500 transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        className={`grid transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="overflow-hidden">
          <div className="space-y-5 border-t border-neutral-800 p-5">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Cpu className="h-3.5 w-3.5 text-neutral-500" />
                <p className="text-xs font-medium text-neutral-200">Text generation</p>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-md border border-neutral-800 bg-neutral-950 p-1">
                {(["server", "gemini", "openai"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      const nextModel = p === "server" ? "" : (TEXT_MODELS[p][0]?.id ?? "");
                      setText({ provider: p, model: nextModel });
                    }}
                    aria-pressed={textProvider === p}
                    className={`rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                      textProvider === p
                        ? "bg-neutral-800 text-neutral-100"
                        : "text-neutral-400 hover:text-neutral-200"
                    }`}
                  >
                    {p === "server" ? "Server (free)" : p === "gemini" ? "Gemini" : "OpenAI/GPT"}
                  </button>
                ))}
              </div>

              {textProvider === "server" ? (
                <p className="mt-2 text-[11px] leading-5 text-neutral-500">
                  Uses the model configured on the server. No key needed.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <Label>Model</Label>
                      {selectedText && <TierBadge tier={selectedText.tier} />}
                    </div>
                    <select
                      value={value.text.model || textOptions[0]?.id}
                      onChange={(e) => setText({ model: e.target.value })}
                      className={inputCls}
                    >
                      {textOptions.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} ({m.tier})
                        </option>
                      ))}
                    </select>
                    {selectedText?.note && (
                      <p className="mt-1 text-[10px] text-neutral-500">{selectedText.note}</p>
                    )}
                  </div>
                  <div>
                    <Label>{textProvider === "gemini" ? "Gemini API key" : "API key"}</Label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-neutral-600" />
                      <input
                        type="password"
                        value={value.text.apiKey}
                        onChange={(e) => setText({ apiKey: e.target.value })}
                        placeholder={textProvider === "gemini" ? "api-key-here" : "api-key-here"}
                        className={`${inputCls} pl-8`}
                        autoComplete="off"
                      />
                    </div>
                  </div>
                  {textProvider === "openai" && (
                    <div>
                      <Label>Base URL (optional, for OpenRouter/Groq/Ollama)</Label>
                      <input
                        type="text"
                        value={value.text.baseUrl}
                        onChange={(e) => setText({ baseUrl: e.target.value })}
                        placeholder="https://api.openai.com/v1"
                        className={inputCls}
                      />
                    </div>
                  )}
                  <p className="text-[10px] leading-4 text-neutral-500">
                    Your key is stored only in this browser (localStorage) and sent to this app’s
                    backend only to make the request.
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-neutral-800 pt-4">
              <div className="mb-2 flex items-center gap-2">
                <ImageIcon className="h-3.5 w-3.5 text-neutral-500" />
                <p className="text-xs font-medium text-neutral-200">
                  Image generation (thumbnails)
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-md border border-neutral-800 bg-neutral-950 p-1">
                {(["server", "cloudflare"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setImage({ provider: p })}
                    aria-pressed={imageProvider === p}
                    className={`rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                      imageProvider === p
                        ? "bg-neutral-800 text-neutral-100"
                        : "text-neutral-400 hover:text-neutral-200"
                    }`}
                  >
                    {p === "server" ? "Server (free)" : "Your Cloudflare"}
                  </button>
                ))}
              </div>

              {imageProvider === "server" ? (
                <p className="mt-2 text-[11px] leading-5 text-neutral-500">
                  Uses the server’s configured Cloudflare worker/model. No key needed.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <Label>Cloudflare image model</Label>
                      {selectedImage && <TierBadge tier={selectedImage.tier} />}
                    </div>
                    <select
                      value={value.image.model || IMAGE_MODELS[0].id}
                      onChange={(e) => setImage({ model: e.target.value })}
                      className={inputCls}
                    >
                      {IMAGE_MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label} ({m.tier})
                        </option>
                      ))}
                    </select>
                    {selectedImage?.note && (
                      <p className="mt-1 text-[10px] text-neutral-500">
                        {selectedImage.note}. 10k free neurons/day per CF account.
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Worker URL (recommended, if you deployed the worker)</Label>
                    <input
                      type="text"
                      value={value.image.workerUrl}
                      onChange={(e) => setImage({ workerUrl: e.target.value })}
                      placeholder="https://<name>.<subdomain>.workers.dev/"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <Label>Worker API key (if your worker requires it)</Label>
                    <input
                      type="password"
                      value={value.image.workerApiKey}
                      onChange={(e) => setImage({ workerApiKey: e.target.value })}
                      placeholder="Bearer key for your worker"
                      className={inputCls}
                      autoComplete="off"
                    />
                  </div>
                  <div className="rounded-md border border-neutral-800 bg-neutral-950/50 p-3">
                    <p className="text-[11px] font-medium text-neutral-300">
                      Or use Workers AI REST directly
                    </p>
                    <div className="mt-2 grid gap-2">
                      <div>
                        <Label>Account ID</Label>
                        <input
                          type="text"
                          value={value.image.accountId}
                          onChange={(e) => setImage({ accountId: e.target.value })}
                          placeholder="32-char account id"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <Label>API token (Workers AI permission)</Label>
                        <input
                          type="password"
                          value={value.image.apiToken}
                          onChange={(e) => setImage({ apiToken: e.target.value })}
                          placeholder="Cloudflare API token"
                          className={inputCls}
                          autoComplete="off"
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-[10px] leading-4 text-neutral-500">
                    Stored only in this browser (localStorage) and sent to this app’s backend only
                    to make the request.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center-safe border-t border-neutral-800 pt-3">
              <div className="flex items-center gap-30">
                <button
                  type="button"
                  onClick={() => {
                    saveModelConfig(DEFAULT_MODEL_CONFIG);
                    onChange(DEFAULT_MODEL_CONFIG);
                    window.location.reload();
                  }}
                  className="text-[11px] text-neutral-400 underline-offset-4 hover:text-neutral-200 hover:underline"
                >
                  Reset to server default
                </button>
                <button
                  type="button"
                  onClick={apply}
                  disabled={!dirty}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-fuchsia-500 px-3 text-xs font-semibold text-neutral-950 transition-colors hover:bg-fuchsia-400 disabled:bg-neutral-800 disabled:text-neutral-500"
                >
                  Select model
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
