import base64
import binascii

import httpx

from app.config import Settings
from app.schemas import ThumbnailRequest, ThumbnailResponse

WORKERS_AI_URL = "https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{model}"
IMAGE_WIDTH = 1280
IMAGE_HEIGHT = 720
GUIDANCE = 4.5
NUM_STEPS = 20
REQUEST_TIMEOUT_SECONDS = 90.0

_MIME_SIGNATURES: tuple[tuple[bytes, str], ...] = (
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"GIF87a", "image/gif"),
    (b"GIF89a", "image/gif"),
    (b"RIFF", "image/webp"),
)


class ThumbnailNotConfiguredError(Exception):
    """Raised when image generation credentials are missing."""


class ThumbnailGenerationError(Exception):
    """Raised when the image provider fails to return an image."""


def build_thumbnail_prompt(payload: ThumbnailRequest) -> str:
    """Build a concise, text-safe prompt for a 16:9 YouTube thumbnail."""
    category = payload.input.category
    style = (
        "music release key art with a bold, iconic focal subject"
        if category == "music"
        else "cinematic film key art with a bold, iconic focal subject"
    )
    return (
        "Create a premium 16:9 YouTube thumbnail.\n"
        f"Category: {category}\n"
        f"Title: {payload.input.title}\n"
        f"Mood and tone: {payload.input.tone}\n"
        f'Text to render exactly, large and fully legible: "{payload.idea.text_overlay}"\n'
        f"Visual direction: {payload.idea.visual_concept}\n"
        f"Context: {payload.input.description}\n\n"
        f"Style: {style}. High contrast, clean composition, cinematic lighting, "
        "professional color grading. The text must be spelled exactly as provided. "
        "Do not add any other words, logos, watermarks, borders, or UI elements. "
        "Keep the composition framed for 16:9."
    )


def _sniff_mime(raw: bytes) -> str:
    """Infer the image MIME type from the decoded bytes."""
    for signature, mime_type in _MIME_SIGNATURES:
        if raw.startswith(signature):
            return mime_type
    return "image/png"


def _extract_image(payload: dict) -> tuple[str, str] | None:
    """Return a base64 image and MIME type from a Workers AI JSON response."""
    result = payload.get("result", payload)
    if not isinstance(result, dict):
        return None

    encoded = result.get("image")
    if not isinstance(encoded, str) or not encoded:
        return None

    if encoded.startswith("data:"):
        header, _, data = encoded.partition(",")
        mime_type = header[5:].split(";")[0] or "image/png"
        return data, mime_type

    try:
        raw = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError):
        return None
    return encoded, _sniff_mime(raw)


def _is_quota_error(status_code: int, detail: str) -> bool:
    lowered = detail.lower()
    return (
        status_code == 429
        or "quota" in lowered
        or "rate limit" in lowered
        or "neuron" in lowered
        or "capacity" in lowered
        or "exceeded" in lowered
    )


def _format_errors(payload: object) -> str | None:
    """Extract a readable message from a Workers AI/worker error payload."""
    if not isinstance(payload, dict):
        return None

    errors = payload.get("errors")
    if isinstance(errors, list) and errors:
        parts = []
        for error in errors:
            if isinstance(error, dict):
                message = str(error.get("message") or "").strip()
                code = error.get("code")
                parts.append(f"{message} (code {code})" if code else message)
            else:
                parts.append(str(error))
        detail = "; ".join(part for part in parts if part)
        if detail:
            return detail

    # Worker format: {"error": "...", "details": "..."}
    error = payload.get("error")
    details = payload.get("details")
    if isinstance(error, str) or isinstance(details, str):
        parts = [str(part).strip() for part in (error, details) if isinstance(part, str) and part.strip()]
        if parts:
            return ": ".join(parts)
    return None


def _error_detail(response: httpx.Response) -> str:
    """Summarize a Workers AI error payload without dumping the whole body."""
    try:
        payload = response.json()
    except ValueError:
        return response.text[:300]

    detail = _format_errors(payload)
    if detail:
        return detail
    return response.text[:300] or f"HTTP {response.status_code}"


async def _post_json(url: str, headers: dict[str, str], body: dict) -> httpx.Response:
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
            return await client.post(url, headers=headers, json=body)
    except httpx.HTTPError as exc:
        raise ThumbnailGenerationError(
            f"Cloudflare image request failed: {exc.__class__.__name__}"
        ) from exc


def _image_response(raw: bytes, mime_type: str, model: str) -> ThumbnailResponse:
    encoded = base64.b64encode(raw).decode("ascii")
    return ThumbnailResponse(
        image=f"data:{mime_type};base64,{encoded}",
        mime_type=mime_type,
        provider="cloudflare",
        model=model,
    )


async def generate_thumbnail(
    payload: ThumbnailRequest,
    settings: Settings,
) -> ThumbnailResponse:
    """Generate a 16:9 thumbnail using Cloudflare Workers AI or a custom worker."""
    prompt = build_thumbnail_prompt(payload).strip()
    request_body = {
        "prompt": prompt,
        "width": IMAGE_WIDTH,
        "height": IMAGE_HEIGHT,
        "guidance": GUIDANCE,
        "num_steps": NUM_STEPS,
    }
    override = payload.image_model

    # Custom worker endpoint (user-provided or server default).
    worker_url = (override.worker_url if override and override.worker_url else "").strip()
    worker_key = (override.worker_api_key if override and override.worker_api_key else "").strip()
    use_worker = bool(worker_url) or (settings.image_worker_configured and not (override and (override.account_id or override.api_token)))
    if use_worker:
        url = worker_url or settings.cloudflare_image_worker_url.strip()
        key = worker_key or settings.cloudflare_image_worker_api_key.strip()
        headers = {"Content-Type": "application/json"}
        if key:
            headers["Authorization"] = f"Bearer {key}"
        response = await _post_json(url, headers, request_body)

        if response.status_code >= 400:
            detail = _error_detail(response)
            if response.status_code in (401, 403):
                raise ThumbnailNotConfiguredError(
                    "Cloudflare image worker rejected the request. Check the worker API key."
                )
            if _is_quota_error(response.status_code, detail):
                raise ThumbnailGenerationError(
                    f"Cloudflare image worker is unavailable: {detail}. "
                    "The worker's Cloudflare account has hit its Workers AI daily free allocation "
                    "(10,000 neurons). Wait for the daily reset or upgrade that Cloudflare account."
                )
            raise ThumbnailGenerationError(f"Image worker request failed ({response.status_code}): {detail}")

        content_type = response.headers.get("content-type", "")
        if not content_type.startswith("image/"):
            raise ThumbnailGenerationError("Image worker did not return an image.")
        mime_type = content_type.split(";")[0]
        return _image_response(response.content, mime_type, "cloudflare-worker")

    # Direct Workers AI REST (user-provided or server default).
    account_id = (override.account_id if override and override.account_id else settings.cloudflare_account_id).strip()
    api_token = (override.api_token if override and override.api_token else settings.cloudflare_api_token).strip()
    model = (
        (override.model if override and override.model else "").strip()
        or settings.resolved_image_model
    )

    if not account_id or not api_token:
        raise ThumbnailNotConfiguredError(
            "Missing Cloudflare image credentials. Use the server default, or provide a worker URL/key "
            "or a Cloudflare Account ID + API token."
        )

    url = WORKERS_AI_URL.format(account_id=account_id, model=model)
    response = await _post_json(url, {"Authorization": f"Bearer {api_token}"}, request_body)

    if response.status_code >= 400:
        detail = _error_detail(response)
        if response.status_code in (401, 403):
            raise ThumbnailNotConfiguredError(
                "Cloudflare rejected the Workers AI credentials. Check the Account ID and API token."
            )
        if _is_quota_error(response.status_code, detail):
            raise ThumbnailGenerationError(
                f"Cloudflare Workers AI is unavailable for {model}: {detail}. "
                "Check Workers AI daily neuron usage or try again later."
            )
        raise ThumbnailGenerationError(
            f"Cloudflare Workers AI request failed ({response.status_code}): {detail}"
        )

    content_type = response.headers.get("content-type", "")
    if content_type.startswith("image/"):
        mime_type = content_type.split(";")[0]
        return _image_response(response.content, mime_type, model)

    try:
        response_payload = response.json()
    except ValueError as exc:
        raise ThumbnailGenerationError(
            "Cloudflare Workers AI returned an unexpected response."
        ) from exc

    if isinstance(response_payload, dict) and response_payload.get("success") is False:
        detail = _format_errors(response_payload) or "Workers AI reported a failed request."
        if _is_quota_error(response.status_code, detail):
            raise ThumbnailGenerationError(
                f"Cloudflare Workers AI is unavailable for {model}: {detail}. "
                "Check Workers AI daily neuron usage or try again later."
            )
        raise ThumbnailGenerationError(f"Cloudflare Workers AI request failed: {detail}")

    extracted = _extract_image(response_payload)
    if extracted is None:
        raise ThumbnailGenerationError(
            "Image generation failed: Cloudflare Workers AI returned no image."
        )

    encoded, _mime_type = extracted
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ThumbnailGenerationError(
            "Image generation failed: Cloudflare returned invalid image data."
        ) from exc

    mime_type = _sniff_mime(raw)
    return _image_response(raw, mime_type, model)
