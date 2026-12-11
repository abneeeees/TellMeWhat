# TellMeWhat? — AI Content Generator for Music & Film

An AI-powered YouTube content idea generator built with **Next.js** (frontend) and **FastAPI** (backend). No database or authentication required — generation logs are stored locally in `localStorage` and searchable via a global searchbar (`Cmd/Ctrl + K`).

## Features

- **4-Step Workflow**: Select **Music** or **Film** → Enter topic & short description → Choose a tone (or type a custom tone) → Click **Generate**.
- **Complete YouTube Package**:
  - 5 YouTube title options
  - Ready-to-paste YouTube description
  - Hashtags & comma-separated SEO video tags
  - 3 thumbnail directions with one-click 16:9 AI image generation (Cloudflare Workers AI)
  - Opening hook (first 5–10s) & pinned comment idea
  - Target audience & content angles
- **One-Click Copy Everything** (plus per-item and per-section copy buttons).
- **Provider-Agnostic AI Backend**: Supports **Google Gemini** (`google-genai`) and **OpenAI / OpenAI-compatible** APIs (OpenAI, Groq, OpenRouter, Ollama, etc.) via `.env`.
- **Global Searchbar & `Cmd/Ctrl + K` Command Palette**: Search `localStorage` logs across titles, descriptions, tones, hashtags, and SEO tags with Music/Film/tone filters.

## Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
cp .env.example .env
# Edit .env to set AI_PROVIDER=gemini (with GEMINI_API_KEY) or AI_PROVIDER=openai (with OPENAI_API_KEY)
# Thumbnail image generation uses Cloudflare:
# - Option A: set CLOUDFLARE_IMAGE_WORKER_URL (+ CLOUDFLARE_IMAGE_WORKER_API_KEY) for a custom worker
# - Option B: set CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN for Workers AI REST API

python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (Next.js)

```bash
cd frontend
cp .env.example .env.local
bun install
bun dev
```

### After Installation and setup from the root

```bash
bun run dev
```

Open `http://localhost:3000`.
