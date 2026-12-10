export type Category = "music" | "film";

export interface TextModelConfig {
  provider?: "gemini" | "openai";
  model?: string;
  api_key?: string;
  base_url?: string;
}

export interface ImageModelConfig {
  model?: string;
  worker_url?: string;
  worker_api_key?: string;
  account_id?: string;
  api_token?: string;
}

export interface GenerateRequest {
  category: Category;
  title: string;
  description: string;
  tone: string;
  text_model?: TextModelConfig;
}

export interface ThumbnailIdea {
  text_overlay: string;
  visual_concept: string;
}

export interface GenerateResponse {
  titles: string[];
  description: string;
  hashtags: string[];
  seo_tags: string[];
  thumbnail_ideas: ThumbnailIdea[];
  opening_hook: string;
  pinned_comment: string;
  target_audience: string;
  content_angles: string[];
  provider: string;
  model: string;
}

export interface ThumbnailRequest {
  input: GenerateRequest;
  idea: ThumbnailIdea;
  image_model?: ImageModelConfig;
}

export interface ThumbnailResponse {
  image: string;
  mime_type: string;
  provider: string;
  model: string;
}

export interface GenerationLog {
  id: string;
  createdAt: string;
  input: GenerateRequest;
  output: GenerateResponse;
}

export interface HealthStatus {
  status: "ok";
  provider: string;
  model: string;
  configured: boolean;
}
