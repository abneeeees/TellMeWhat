from typing import Literal

from pydantic import BaseModel, Field, field_validator

Category = Literal["music", "film"]
TextProvider = Literal["gemini", "openai"]


class TextModelConfig(BaseModel):
    """Optional per-request text model override. When omitted, server defaults are used."""

    provider: TextProvider | None = None
    model: str = Field(default="", max_length=120)
    api_key: str = Field(default="", max_length=500)
    base_url: str = Field(default="", max_length=500)

    @field_validator("model", "api_key", "base_url")
    @classmethod
    def strip_optional(cls, value: str) -> str:
        return value.strip()


class ImageModelConfig(BaseModel):
    """Optional per-request image model override. When omitted, server defaults are used."""

    model: str = Field(default="", max_length=200)
    worker_url: str = Field(default="", max_length=500)
    worker_api_key: str = Field(default="", max_length=500)
    account_id: str = Field(default="", max_length=200)
    api_token: str = Field(default="", max_length=500)

    @field_validator("model", "worker_url", "worker_api_key", "account_id", "api_token")
    @classmethod
    def strip_optional(cls, value: str) -> str:
        return value.strip()


class GenerateRequest(BaseModel):
    """Incoming payload from the Idea Machine form."""

    category: Category
    title: str = Field(..., min_length=1, max_length=120)
    description: str = Field(..., min_length=1, max_length=600)
    tone: str = Field(..., min_length=1, max_length=80)
    text_model: TextModelConfig | None = None

    @field_validator("title", "description", "tone")
    @classmethod
    def strip_and_require_non_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank or whitespace only.")
        return cleaned


class ThumbnailIdea(BaseModel):
    """Thumbnail text overlay and visual direction pair."""

    text_overlay: str = Field(
        ..., min_length=1, max_length=60, description="Short 2-5 word punchy text for the thumbnail."
    )
    visual_concept: str = Field(
        ...,
        min_length=1,
        max_length=400,
        description="Clear visual composition and focal point idea.",
    )

    @field_validator("text_overlay", "visual_concept")
    @classmethod
    def strip_and_require_non_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank or whitespace only.")
        return cleaned


class GeneratedContent(BaseModel):
    """Structured creator assets returned by the AI provider."""

    titles: list[str] = Field(..., min_length=1, description="5 YouTube title options across varied hooks.")
    description: str = Field(..., description="Ready-to-paste YouTube description with hook, context, and CTA.")
    hashtags: list[str] = Field(..., min_length=1, description="5-8 hashtags prefixed with #.")
    seo_tags: list[str] = Field(..., min_length=1, description="12-18 YouTube SEO keyword tags.")
    thumbnail_ideas: list[ThumbnailIdea] = Field(..., min_length=1, description="3 thumbnail text + visual ideas.")
    opening_hook: str = Field(..., description="First 5-10 seconds spoken/visual intro hook.")
    pinned_comment: str = Field(..., description="Engagement-driving pinned comment prompt.")
    target_audience: str = Field(..., description="Primary viewer persona and why this resonates.")
    content_angles: list[str] = Field(..., min_length=1, description="3-4 distinct video or Short angles.")

    @field_validator("hashtags")
    @classmethod
    def normalize_hashtags(cls, tags: list[str]) -> list[str]:
        normalized: list[str] = []
        for tag in tags:
            cleaned = tag.strip().replace(" ", "")
            if not cleaned:
                continue
            normalized.append(cleaned if cleaned.startswith("#") else f"#{cleaned}")
        return normalized or ["#YouTube"]


class GenerateResponse(GeneratedContent):
    """API response including provider metadata."""

    provider: str
    model: str


class ThumbnailRequest(BaseModel):
    """Input for generating a single 16:9 thumbnail image."""

    input: GenerateRequest
    idea: ThumbnailIdea
    image_model: ImageModelConfig | None = None


class ThumbnailResponse(BaseModel):
    """Generated thumbnail image returned as a data URL."""

    image: str = Field(..., description="Image encoded as a data URL.")
    mime_type: str = Field(..., description="Image MIME type, e.g. image/png.")
    provider: str
    model: str


class HealthResponse(BaseModel):
    """Backend health and provider status check."""

    status: Literal["ok"]
    provider: str
    model: str
    configured: bool
