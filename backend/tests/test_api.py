from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import app, get_ai_provider_factory
from app.providers.base import AIProvider, ProviderUpstreamError
from app.schemas import GeneratedContent, ThumbnailIdea, ThumbnailResponse

client = TestClient(app)


class StubProvider(AIProvider):
    provider_name = "gemini"
    model_name = "gemini-2.5-flash"

    async def generate(self, system_prompt: str, user_prompt: str) -> GeneratedContent:
        return GeneratedContent(
            titles=[
                "Midnight Skyline: The Track That Redefined Synthwave",
                "Why Everyone Is Obsessed With Midnight Skyline",
                "Midnight Skyline (Official Visual Breakdown)",
                "The Hidden Emotion Inside Midnight Skyline",
                "Midnight Skyline in 60 Seconds #Shorts",
            ],
            description="A late-night synthwave drive through neon rain.\n\nSubscribe for more releases!",
            hashtags=["Synthwave", "#MidnightSkyline", "Indie Music"],
            seo_tags=["synthwave", "midnight skyline", "retrowave", "night drive music"],
            thumbnail_ideas=[
                ThumbnailIdea(text_overlay="NEON NIGHTS", visual_concept="Wet asphalt reflecting magenta skyline"),
                ThumbnailIdea(text_overlay="PURE VIBE", visual_concept="Silhouette in car looking at city lights"),
                ThumbnailIdea(text_overlay="WAIT FOR IT", visual_concept="Waveform glow over retro horizon"),
            ],
            opening_hook="Turn off the lights and listen to the first four bars of this.",
            pinned_comment="Which timestamp hit the hardest for you?",
            target_audience="Late-night listeners, synthwave fans, and lo-fi/retrowave creators.",
            content_angles=["Full visualizer upload", "Producer breakdown", "15s Shorts loop"],
        )


class FailingProvider(AIProvider):
    provider_name = "openai"
    model_name = "gpt-4o-mini"

    async def generate(self, system_prompt: str, user_prompt: str) -> GeneratedContent:
        raise ProviderUpstreamError("Upstream timeout")


def test_health_unconfigured() -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        ai_provider="gemini",
        ai_model="",
        gemini_api_key="",
        openai_api_key="",
    )
    try:
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data == {
            "status": "ok",
            "provider": "gemini",
            "model": "gemini-3.5-flash-lite",
            "configured": False,
        }
    finally:
        app.dependency_overrides.clear()


def test_generate_success_normalizes_hashtags() -> None:
    app.dependency_overrides[get_ai_provider_factory] = lambda: (lambda override=None: StubProvider())
    try:
        res = client.post(
            "/api/generate",
            json={
                "category": "music",
                "title": "Midnight Skyline",
                "description": "A dreamy synthwave track about driving through Tokyo at 2 AM.",
                "tone": "Cinematic",
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert len(data["titles"]) == 5
        assert data["hashtags"] == ["#Synthwave", "#MidnightSkyline", "#IndieMusic"]
        assert data["provider"] == "gemini"
        assert data["model"] == "gemini-2.5-flash"
        assert len(data["thumbnail_ideas"]) == 3
    finally:
        app.dependency_overrides.clear()


def test_generate_missing_api_key_returns_503() -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(
        ai_provider="openai",
        openai_api_key="",
    )
    try:
        res = client.post(
            "/api/generate",
            json={
                "category": "film",
                "title": "Dune: Part Two",
                "description": "Sci-fi epic exploring power, prophecy, and desert warfare.",
                "tone": "Analytical",
            },
        )
        assert res.status_code == 503
        assert "OPENAI_API_KEY" in res.json()["detail"]
    finally:
        app.dependency_overrides.clear()


def test_generate_upstream_error_returns_502() -> None:
    app.dependency_overrides[get_ai_provider_factory] = lambda: (lambda override=None: FailingProvider())
    try:
        res = client.post(
            "/api/generate",
            json={
                "category": "film",
                "title": "Interstellar",
                "description": "Astronauts travel through a wormhole to save humanity.",
                "tone": "Emotional",
            },
        )
        assert res.status_code == 502
        assert "Upstream timeout" in res.json()["detail"]
    finally:
        app.dependency_overrides.clear()


def test_generate_rejects_blank_fields() -> None:
    res = client.post(
        "/api/generate",
        json={
            "category": "music",
            "title": "   ",
            "description": "Valid description",
            "tone": "Chill",
        },
    )
    assert res.status_code == 422


THUMBNAIL_PAYLOAD = {
    "input": {
        "category": "music",
        "title": "Midnight Skyline",
        "description": "A moody synthwave track built for late-night drives.",
        "tone": "Cinematic",
    },
    "idea": {
        "text_overlay": "NEON NIGHTS",
        "visual_concept": "Wet asphalt reflecting a magenta skyline.",
    },
}


def test_thumbnail_requires_cloudflare_credentials() -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(
        cloudflare_image_worker_url="",
        cloudflare_account_id="",
        cloudflare_api_token="",
        _env_file=None,
    )
    try:
        res = client.post("/api/thumbnails", json=THUMBNAIL_PAYLOAD)
        assert res.status_code == 503
        assert "Missing Cloudflare image credentials" in res.json()["detail"]
    finally:
        app.dependency_overrides.clear()


def test_thumbnail_success(monkeypatch) -> None:
    async def fake_generate(payload, settings: Settings) -> ThumbnailResponse:
        return ThumbnailResponse(
            image="data:image/png;base64,AAAA",
            mime_type="image/png",
            provider="cloudflare",
            model=settings.resolved_image_model,
        )

    monkeypatch.setattr("app.main.generate_thumbnail", fake_generate)
    app.dependency_overrides[get_settings] = lambda: Settings(
        cloudflare_account_id="test-account",
        cloudflare_api_token="test-token",
        cloudflare_image_model="@cf/leonardo/lucid-origin",
    )
    try:
        res = client.post("/api/thumbnails", json=THUMBNAIL_PAYLOAD)
        assert res.status_code == 200
        data = res.json()
        assert data["image"] == "data:image/png;base64,AAAA"
        assert data["mime_type"] == "image/png"
        assert data["provider"] == "cloudflare"
        assert data["model"] == "@cf/leonardo/lucid-origin"
    finally:
        app.dependency_overrides.clear()


def test_thumbnail_rejects_blank_idea() -> None:
    payload = {
        **THUMBNAIL_PAYLOAD,
        "idea": {"text_overlay": "   ", "visual_concept": "Neon skyline."},
    }
    res = client.post("/api/thumbnails", json=payload)
    assert res.status_code == 422
