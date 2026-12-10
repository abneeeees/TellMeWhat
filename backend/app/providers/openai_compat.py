from openai import AsyncOpenAI
from pydantic import ValidationError

from app.providers.base import AIProvider, ProviderUpstreamError, strip_json_fences
from app.schemas import GeneratedContent


class OpenAICompatProvider(AIProvider):
    """OpenAI and OpenAI-compatible adapter (OpenAI, Groq, OpenRouter, Ollama, etc.)."""

    provider_name = "openai"

    def __init__(self, api_key: str, model_name: str, base_url: str = "") -> None:
        self.model_name = model_name
        cleaned_url = base_url.strip() or None
        self._client = AsyncOpenAI(api_key=api_key, base_url=cleaned_url)

    async def generate(self, system_prompt: str, user_prompt: str) -> GeneratedContent:
        try:
            completion = await self._client.chat.completions.create(
                model=self.model_name,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                response_format={"type": "json_object"},
                temperature=0.8,
            )
        except Exception as exc:
            raise ProviderUpstreamError(f"OpenAI-compatible API request failed: {exc}") from exc

        choices = completion.choices or []
        content = choices[0].message.content if choices and choices[0].message else None
        if not content or not content.strip():
            raise ProviderUpstreamError("OpenAI-compatible provider returned an empty response.")

        try:
            return GeneratedContent.model_validate_json(strip_json_fences(content))
        except ValidationError as exc:
            raise ProviderUpstreamError(f"Provider returned invalid structured JSON: {exc}") from exc
