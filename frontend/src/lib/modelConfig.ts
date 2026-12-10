export type TextProviderId = "server" | "gemini" | "openai";
export type ImageProviderId = "server" | "cloudflare";

export interface TextModelOption {
  id: string;
  label: string;
  tier: "free" | "paid";
  note?: string;
}

export interface ImageModelOption {
  id: string;
  label: string;
  tier: "free" | "paid";
  note?: string;
}

export interface ModelConfig {
  text: {
    provider: TextProviderId;
    model: string;
    apiKey: string;
    baseUrl: string; // for openai-compatible
  };
  image: {
    provider: ImageProviderId;
    model: string;
    workerUrl: string;
    workerApiKey: string;
    accountId: string;
    apiToken: string;
  };
}

export const TEXT_MODELS: Record<Exclude<TextProviderId, "server">, TextModelOption[]> = {
  gemini: [
    {
      id: "gemini-3.5-flash-lite",
      label: "Gemini 3.5 Flash Lite",
      tier: "free",
      note: "fast, economical, free tier",
    },
    {
      id: "gemini-3.8-flash",
      label: "Gemini 3.8 Flash",
      tier: "free",
      note: "strong reasoning, coding and general tasks",
    },
  ],

  openai: [
    {
      id: "gpt-6-luna",
      label: "GPT-6 Luna",
      tier: "paid",
      note: "lightweight, economical generation",
    },
    {
      id: "gpt-6.1-terra",
      label: "GPT-6.1 Terra",
      tier: "paid",
      note: "fast, balanced performance",
    },
    {
      id: "gpt-6.2-sol",
      label: "GPT-6.2 Sol",
      tier: "paid",
      note: "advanced reasoning and coding",
    },
    {
      id: "gpt-6.2-astra",
      label: "GPT-6.2 Astra",
      tier: "paid",
      note: "flagship reasoning and complex tasks",
    },
  ],
};

export const IMAGE_MODELS: ImageModelOption[] = [
  {
    id: "@cf/black-forest-labs/flux-1-schnell",
    label: "FLUX.1 Schnell",
    tier: "free",
    note: "fast generation, lowest neuron cost",
  },
  {
    id: "@cf/black-forest-labs/flux-2-klein-4b",
    label: "FLUX.2 Klein 4B",
    tier: "free",
    note: "efficient generation and image editing",
  },
  {
    id: "@cf/leonardo/lucid-origin",
    label: "Lucid Origin",
    tier: "paid",
    note: "high-quality image generation",
  },
  {
    id: "@cf/leonardo/phoenix-1.0",
    label: "Phoenix 1.0",
    tier: "paid",
    note: "strong prompt adherence",
  },
  {
    id: "@cf/black-forest-labs/flux-2-dev",
    label: "FLUX.2 Dev",
    tier: "paid",
    note: "advanced image generation",
  },
];

export const DEFAULT_MODEL_CONFIG: ModelConfig = {
  text: { provider: "server", model: "", apiKey: "", baseUrl: "" },
  image: {
    provider: "server",
    model: "@cf/leonardo/lucid-origin",
    workerUrl: "",
    workerApiKey: "",
    accountId: "",
    apiToken: "",
  },
};

const STORAGE_KEY = "tellmewhat.modelConfig.v1";

export function loadModelConfig(): ModelConfig {
  if (typeof window === "undefined") return DEFAULT_MODEL_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_MODEL_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ModelConfig>;
    return {
      text: { ...DEFAULT_MODEL_CONFIG.text, ...(parsed.text ?? {}) },
      image: { ...DEFAULT_MODEL_CONFIG.image, ...(parsed.image ?? {}) },
    };
  } catch {
    return DEFAULT_MODEL_CONFIG;
  }
}

export function saveModelConfig(config: ModelConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function buildTextOverride(config: ModelConfig) {
  if (config.text.provider === "server") return undefined;
  return {
    provider: config.text.provider,
    model: config.text.model.trim() || undefined,
    api_key: config.text.apiKey.trim() || undefined,
    base_url: config.text.baseUrl.trim() || undefined,
  };
}

export function buildImageOverride(config: ModelConfig) {
  if (config.image.provider === "server") return undefined;
  return {
    model: config.image.model.trim() || undefined,
    worker_url: config.image.workerUrl.trim() || undefined,
    worker_api_key: config.image.workerApiKey.trim() || undefined,
    account_id: config.image.accountId.trim() || undefined,
    api_token: config.image.apiToken.trim() || undefined,
  };
}
