from collections.abc import Callable

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings, get_settings
from app.images import (
    ThumbnailGenerationError,
    ThumbnailNotConfiguredError,
    generate_thumbnail,
)
from app.prompts import build_prompts
from app.providers import build_provider
from app.providers.base import AIProvider, ProviderConfigError, ProviderUpstreamError
from app.schemas import (
    GenerateRequest,
    GenerateResponse,
    HealthResponse,
    TextModelConfig,
    ThumbnailRequest,
    ThumbnailResponse,
)

app = FastAPI(
    title="MoonDevs Idea Machine API",
    description="AI-powered YouTube content generator for Music and Film topics.",
    version="0.1.0",
)

_settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=_settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_ai_provider_factory(
    settings: Settings = Depends(get_settings),
) -> Callable[[TextModelConfig | None], AIProvider]:
    """Return a lazy factory so request body validation runs before credential checks."""
    return lambda override=None: build_provider(settings, override)


@app.get("/api/health", response_model=HealthResponse)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return service health and active AI provider metadata."""
    return HealthResponse(
        status="ok",
        provider=settings.ai_provider,
        model=settings.resolved_model,
        configured=settings.is_configured,
    )


@app.post("/api/generate", response_model=GenerateResponse)
async def generate_content(
    payload: GenerateRequest,
    provider_factory: Callable[[TextModelConfig | None], AIProvider] = Depends(get_ai_provider_factory),
) -> GenerateResponse:
    """Generate YouTube titles, description, hashtags, tags, and creator assets."""
    try:
        provider = provider_factory(payload.text_model)
    except ProviderConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    include_schema = provider.provider_name != "gemini"
    system_prompt, user_prompt = build_prompts(payload, include_json_schema=include_schema)

    try:
        generated = await provider.generate(system_prompt=system_prompt, user_prompt=user_prompt)
    except ProviderUpstreamError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    return GenerateResponse(
        **generated.model_dump(),
        provider=provider.provider_name,
        model=provider.model_name,
    )


@app.post("/api/thumbnails", response_model=ThumbnailResponse)
async def generate_thumbnail_image(
    payload: ThumbnailRequest,
    settings: Settings = Depends(get_settings),
) -> ThumbnailResponse:
    """Generate one 16:9 thumbnail image from a saved thumbnail direction."""
    try:
        return await generate_thumbnail(payload, settings)
    except ThumbnailNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ThumbnailGenerationError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
