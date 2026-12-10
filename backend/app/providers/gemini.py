from google import genai
from google.genai import types
from pydantic import ValidationError

from app.providers.base import AIProvider, ProviderUpstreamError, strip_json_fences
from app.schemas import GeneratedContent


class GeminiProvider(AIProvider):
    """Google Gemini adapter using the official google-genai SDK."""

    provider_name = "gemini"

    def __init__(self, api_key: str, model_name: str) -> None:
        self.model_name = model_name
        self._client = genai.Client(api_key=api_key)

    async def generate(self, system_prompt: str, user_prompt: str) -> GeneratedContent:
        try:
            response = await self._client.aio.models.generate_content(
                model=self.model_name,
                contents=user_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    response_mime_type="application/json",
                    response_schema=GeneratedContent,
                    temperature=0.8,
                ),
            )
        except Exception as exc:
            raise ProviderUpstreamError(f"Gemini API request failed: {exc}") from exc

        if isinstance(response.parsed, GeneratedContent):
            return response.parsed

        raw_text = response.text or ""
        if not raw_text.strip():
            raise ProviderUpstreamError("Gemini returned an empty response.")

        try:
            return GeneratedContent.model_validate_json(strip_json_fences(raw_text))
        except ValidationError as exc:
            raise ProviderUpstreamError(f"Gemini returned invalid structured JSON: {exc}") from exc
