from app.config import Settings
from app.providers.base import AIProvider, ProviderConfigError
from app.providers.gemini import GeminiProvider
from app.providers.openai_compat import OpenAICompatProvider


def build_provider(settings: Settings) -> AIProvider:
    """Instantiate the configured AI provider or raise ProviderConfigError."""
    if settings.ai_provider == "gemini":
        if not settings.gemini_api_key.strip():
            raise ProviderConfigError(
                "GEMINI_API_KEY is not set. Add it to backend/.env or switch AI_PROVIDER=openai."
            )
        return GeminiProvider(
            api_key=settings.gemini_api_key.strip(),
            model_name=settings.resolved_model,
        )

    if not settings.openai_api_key.strip():
        raise ProviderConfigError(
            "OPENAI_API_KEY is not set. Add it to backend/.env or switch AI_PROVIDER=gemini."
        )
    return OpenAICompatProvider(
        api_key=settings.openai_api_key.strip(),
        model_name=settings.resolved_model,
        base_url=settings.openai_base_url,
    )
