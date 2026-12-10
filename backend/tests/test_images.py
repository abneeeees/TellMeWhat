import asyncio
import base64

import httpx
import pytest

from app.config import Settings
from app.images import (
    ThumbnailGenerationError,
    ThumbnailNotConfiguredError,
    _extract_image,
    _sniff_mime,
    build_thumbnail_prompt,
    generate_thumbnail,
)
from app.schemas import GenerateRequest, ThumbnailIdea, ThumbnailRequest

THUMBNAIL_REQUEST = ThumbnailRequest(
    input=GenerateRequest(
        category="music",
        title="Midnight Skyline",
        description="A moody synthwave track built for late-night drives.",
        tone="Cinematic",
    ),
    idea=ThumbnailIdea(
        text_overlay="NEON NIGHTS",
        visual_concept="Wet asphalt reflecting a magenta skyline.",
    ),
)

PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16
PNG_B64 = base64.b64encode(PNG_BYTES).decode("ascii")


def run(coro):
    return asyncio.run(coro)


class FakeResponse:
    def __init__(self, status_code, payload=None, content=b"", headers=None) -> None:
        self.status_code = status_code
        self._payload = payload
        self.content = content
        self.headers = headers or {"content-type": "application/json"}
        self.text = "" if payload is None else str(payload)

    def json(self):
        if self._payload is None:
            raise ValueError("no json")
        return self._payload


class FakeClient:
    response: FakeResponse
    last_request: dict

    def __init__(self, *args, **kwargs) -> None:
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return None

    async def post(self, url, headers=None, json=None):
        FakeClient.last_request = {"url": url, "headers": headers, "json": json}
        return FakeClient.response


def settings(**overrides) -> Settings:
    values = {
        "cloudflare_account_id": "account-123",
        "cloudflare_api_token": "token-456",
        "cloudflare_image_model": "@cf/leonardo/lucid-origin",
        "cloudflare_image_worker_url": "",
        "cloudflare_image_worker_api_key": "",
    }
    values.update(overrides)
    return Settings(_env_file=None, **values)


def test_prompt_mentions_text_once_direction() -> None:
    prompt = build_thumbnail_prompt(THUMBNAIL_REQUEST)
    assert "NEON NIGHTS" in prompt
    assert "Wet asphalt reflecting a magenta skyline." in prompt
    assert "16:9" in prompt


def test_extract_image_reads_workers_ai_envelope() -> None:
    extracted = _extract_image({"result": {"image": PNG_B64}})
    assert extracted == (PNG_B64, "image/png")


def test_sniff_mime_detects_jpeg() -> None:
    assert _sniff_mime(b"\xff\xd8\xff\xe0") == "image/jpeg"


def test_generate_thumbnail_requires_credentials() -> None:
    with pytest.raises(ThumbnailNotConfiguredError):
        run(generate_thumbnail(THUMBNAIL_REQUEST, settings(cloudflare_api_token="")))


def test_generate_thumbnail_posts_worker_style_request(monkeypatch) -> None:
    FakeClient.response = FakeResponse(200, {"success": True, "result": {"image": PNG_B64}})
    monkeypatch.setattr("app.images.httpx.AsyncClient", FakeClient)

    result = run(generate_thumbnail(THUMBNAIL_REQUEST, settings()))

    # Worker returns a base64 image; we decode bytes (like the worker) and return a data URL.
    assert result.image == f"data:image/png;base64,{PNG_B64}"
    assert result.mime_type == "image/png"
    assert result.provider == "cloudflare"
    assert result.model == "@cf/leonardo/lucid-origin"
    request = FakeClient.last_request
    assert request["json"]["width"] == 1280
    assert request["json"]["height"] == 720
    assert request["json"]["guidance"] == 4.5
    assert request["json"]["num_steps"] == 20
    assert request["headers"]["Authorization"] == "Bearer token-456"
    assert "/accounts/account-123/ai/run/@cf/leonardo/lucid-origin" in request["url"]


def test_generate_thumbnail_accepts_binary_image(monkeypatch) -> None:
    FakeClient.response = FakeResponse(
        200,
        payload=None,
        content=PNG_BYTES,
        headers={"content-type": "image/png"},
    )
    monkeypatch.setattr("app.images.httpx.AsyncClient", FakeClient)

    result = run(generate_thumbnail(THUMBNAIL_REQUEST, settings()))

    assert result.image == f"data:image/png;base64,{PNG_B64}"


def test_generate_thumbnail_maps_quota_error(monkeypatch) -> None:
    FakeClient.response = FakeResponse(
        429,
        {"success": False, "errors": [{"code": 3040, "message": "Capacity temporarily exceeded"}]},
    )
    monkeypatch.setattr("app.images.httpx.AsyncClient", FakeClient)

    with pytest.raises(ThumbnailGenerationError) as excinfo:
        run(generate_thumbnail(THUMBNAIL_REQUEST, settings()))

    assert "daily neuron usage" in str(excinfo.value)


def test_generate_thumbnail_maps_auth_error(monkeypatch) -> None:
    FakeClient.response = FakeResponse(
        401,
        {"success": False, "errors": [{"code": 10000, "message": "Authentication error"}]},
    )
    monkeypatch.setattr("app.images.httpx.AsyncClient", FakeClient)

    with pytest.raises(ThumbnailNotConfiguredError) as excinfo:
        run(generate_thumbnail(THUMBNAIL_REQUEST, settings()))

    assert "Account ID and API token" in str(excinfo.value)


def test_generate_thumbnail_surfaces_failed_payload(monkeypatch) -> None:
    FakeClient.response = FakeResponse(
        200,
        {"success": False, "errors": [{"code": 5006, "message": "Invalid prompt"}]},
    )
    monkeypatch.setattr("app.images.httpx.AsyncClient", FakeClient)

    with pytest.raises(ThumbnailGenerationError) as excinfo:
        run(generate_thumbnail(THUMBNAIL_REQUEST, settings()))

    assert "Invalid prompt" in str(excinfo.value)


def test_generate_thumbnail_handles_network_error(monkeypatch) -> None:
    class FailingClient(FakeClient):
        async def post(self, url, headers=None, json=None):
            raise httpx.ConnectError("boom")

    monkeypatch.setattr("app.images.httpx.AsyncClient", FailingClient)

    with pytest.raises(ThumbnailGenerationError) as excinfo:
        run(generate_thumbnail(THUMBNAIL_REQUEST, settings()))

    assert "ConnectError" in str(excinfo.value)


def test_generate_thumbnail_uses_custom_worker(monkeypatch) -> None:
    FakeClient.response = FakeResponse(
        200,
        payload=None,
        content=PNG_BYTES,
        headers={"content-type": "image/jpeg"},
    )
    monkeypatch.setattr("app.images.httpx.AsyncClient", FakeClient)

    result = run(
        generate_thumbnail(
            THUMBNAIL_REQUEST,
            settings(
                cloudflare_image_worker_url="https://example.workers.dev/",
                cloudflare_image_worker_api_key="worker-key",
                cloudflare_account_id="",
                cloudflare_api_token="",
            ),
        )
    )

    assert result.image == f"data:image/jpeg;base64,{PNG_B64}"
    assert result.mime_type == "image/jpeg"
    assert result.provider == "cloudflare"
    assert result.model == "cloudflare-worker"
    request = FakeClient.last_request
    assert request["url"] == "https://example.workers.dev/"
    assert request["headers"]["Authorization"] == "Bearer worker-key"
    assert request["json"]["prompt"].strip()
