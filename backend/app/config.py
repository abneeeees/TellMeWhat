from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ai_provider: Literal["gemini", "openai"] = "gemini"
    ai_model: str = ""
    gemini_api_key: str = ""
    openai_api_key: str = ""
    openai_base_url: str = ""
    cloudflare_account_id: str = ""
    cloudflare_api_token: str = ""
    cloudflare_image_model: str = "@cf/leonardo/lucid-origin"
    # Optional: call a custom Cloudflare Worker that returns image bytes (see worker.js).
    cloudflare_image_worker_url: str = ""
    cloudflare_image_worker_api_key: str = ""
    cors_origins: str = "http://localhost:3000"

    @property
    def resolved_model(self) -> str:
        """Return the configured model or the provider's sensible default."""
        if self.ai_model.strip():
            return self.ai_model.strip()
        return "gemini-3.5-flash-lite" if self.ai_provider == "gemini" else "gpt-4o-mini"

    @property
    def resolved_image_model(self) -> str:
        """Return the configured Workers AI image model or the default."""
        return self.cloudflare_image_model.strip() or "@cf/leonardo/lucid-origin"

    @property
    def image_worker_configured(self) -> bool:
        """Whether a custom image worker endpoint is configured."""
        return bool(self.cloudflare_image_worker_url.strip())

    @property
    def is_configured(self) -> bool:
        """Whether credentials exist for the currently selected AI provider."""
        if self.ai_provider == "gemini":
            return bool(self.gemini_api_key.strip())
        return bool(self.openai_api_key.strip())

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a clean list."""
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        return origins or ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
