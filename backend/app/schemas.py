from typing import Literal

from pydantic import BaseModel, Field, field_validator

Category = Literal["music", "film"]


class GenerateRequest(BaseModel):
    """Incoming payload from the Idea Machine form."""

    category: Category
    title: str = Field(..., min_length=1, max_length=120)
    description: str = Field(..., min_length=1, max_length=600)
    tone: str = Field(..., min_length=1, max_length=80)

    @field_validator("title", "description", "tone")
    @classmethod
    def strip_and_require_non_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank or whitespace only.")
        return cleaned


class ThumbnailIdea(BaseModel):
    """Thumbnail text overlay and visual direction pair."""

    text_overlay: str = Field(..., description="Short 2-5 word punchy text for the thumbnail.")
    visual_concept: str = Field(..., description="Clear visual composition and focal point idea.")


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


class HealthResponse(BaseModel):
    """Backend health and provider status check."""

    status: Literal["ok"]
    provider: str
    model: str
    configured: bool
