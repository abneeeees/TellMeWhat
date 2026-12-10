import json

from app.schemas import GenerateRequest, GeneratedContent

_CATEGORY_GUIDANCE = {
    "music": (
        "You are crafting YouTube packaging for a MUSIC topic (official release, lyric video, "
        "beat/mix, cover, acoustic session, or music breakdown). Optimize for listener discovery, "
        "mood/genre keywords, replay value, and community engagement."
    ),
    "film": (
        "You are crafting YouTube packaging for a FILM topic (movie review, video essay, scene "
        "breakdown, trailer reaction, lore deep-dive, or short film release). Optimize for "
        "curiosity-gap CTR, spoiler-safe intrigue, cinematography/storytelling keywords, and discussion."
    ),
}


def build_prompts(payload: GenerateRequest, include_json_schema: bool = False) -> tuple[str, str]:
    """Build system and user prompts tailored to Music or Film content generation."""
    category_note = _CATEGORY_GUIDANCE[payload.category]
    system_parts = [
        "You are an expert YouTube creative strategist and SEO copywriter.",
        category_note,
        (
            "Deliver high-signal, original, non-generic assets matching the requested tone:\n"
            "- titles: exactly 5 varied YouTube titles (curiosity, emotional, direct/SEO, bold take, Shorts-friendly).\n"
            "- description: a well-structured YouTube description with an opening hook, context paragraph, "
            "optional timestamp placeholder, and a clear call-to-action.\n"
            "- hashtags: 6 to 8 relevant #hashtags (no spaces inside hashtags).\n"
            "- seo_tags: 12 to 16 YouTube Studio keyword tags (plain words/phrases, no #).\n"
            "- thumbnail_ideas: exactly 3 concepts, each with a punchy 2-4 word text_overlay and vivid visual_concept.\n"
            "- opening_hook: a 1-2 sentence hook for the first 5-10 seconds of the video.\n"
            "- pinned_comment: a conversational pinned comment that sparks replies.\n"
            "- target_audience: concise description of the core viewer persona.\n"
            "- content_angles: 3 to 4 distinct formats/angles (e.g., Shorts cut, breakdown, comparison)."
        ),
    ]

    if include_json_schema:
        schema_json = json.dumps(GeneratedContent.model_json_schema(), indent=2)
        system_parts.append(
            "Respond ONLY with valid JSON matching this JSON Schema (no markdown fences, no commentary):\n"
            f"{schema_json}"
        )

    user_prompt = (
        f"Category: {payload.category.upper()}\n"
        f"Name / Topic: {payload.title}\n"
        f"Short Description: {payload.description}\n"
        f"Desired Tone: {payload.tone}\n\n"
        "Generate the complete YouTube content package now."
    )
    return "\n\n".join(system_parts), user_prompt
