from app.config import Settings
from app.providers.base import AIProvider, ProviderConfigError
from app.providers.gemini import GeminiProvider
from app.providers.openai_compat import OpenAICompatProvider
from app.schemas import TextModelConfig


def _default_model(provider: str) -> str:
    return "gemini-3.5-flash-lite" if provider == "gemini" else "gpt-4o-mini"


def build_provider(settings: Settings, override: TextModelConfig | None = None) -> AIProvider:
    """Instantiate the configured AI provider or raise ProviderConfigError."""
    if override and override.provider:
        provider = override.provider
        model = override.model or _default_model(provider)
        api_key = override.api_key
        base_url = override.base_url

        if provider == "gemini":
            if not api_key:
                raise ProviderConfigError(
                    "Gemini API key is required when using a custom Gemini model."
                )
            return GeminiProvider(api_key=api_key, model_name=model)

        if not api_key:
            raise ProviderConfigError(
                "API key is required when using a custom OpenAI-compatible model."
            )
        return OpenAICompatProvider(api_key=api_key, model_name=model, base_url=base_url)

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
