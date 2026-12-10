export type Category = "music" | "film";

export interface GenerateRequest {
  category: Category;
  title: string;
  description: string;
  tone: string;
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
