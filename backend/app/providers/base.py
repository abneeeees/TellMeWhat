from abc import ABC, abstractmethod

from app.schemas import GeneratedContent


class ProviderConfigError(Exception):
    """Raised when the configured AI provider lacks required credentials or settings."""


class ProviderUpstreamError(Exception):
    """Raised when the upstream AI API fails or returns invalid structured output."""


class AIProvider(ABC):
    """Abstract base class for AI content generation providers."""

    provider_name: str
    model_name: str

    @abstractmethod
    async def generate(self, system_prompt: str, user_prompt: str) -> GeneratedContent:
        """Generate structured creator content from system and user prompts."""


def strip_json_fences(raw_text: str) -> str:
    """Remove optional markdown code fences around JSON output."""
    text = raw_text.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text
