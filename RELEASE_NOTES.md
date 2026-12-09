# Release Notes: Get Advice Plugin

## v0.0.13 (2026-12-09)

**Initial Modular Release, Reliability Hardening & Full Test Coverage**

This release brings the modernized **Get Advice** plugin (`anp-33-get-advice`) to Amplenote with two instant insert-at-cursor advice actions (`AdviceSlip` and `AI Advice`) and a structured AI advice note generator (`AI Advice Note`).

- **1-Click Install**: [Amplenote Plugin Directory](https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP)
- **Video Walkthrough**: [Watch on YouTube](https://youtu.be/GxN3LphzPfQ)

### 🚀 New Features

- **AdviceSlip (`insertText`)**: Prompts for an optional topic (leave blank for random), fetches from `api.adviceslip.com`, decodes HTML entities, and inserts a formatted blockquote at the cursor — no API key required.
- **AI Advice (`insertText`)**: Picks a concrete random topic from 23 built-in subjects and inserts a concise, Gemini-generated piece of advice at the cursor without interrupting your flow with a dialog.
- **AI Advice Note (`appOption`)**: Prompts for your Gemini model (`gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.8-flash`, or `gemini-3-flash-preview`), topic dropdown or custom text override (up to 120 characters), and a **Keep It Simple** toggle, then creates a structured note tagged `-reports/-ai-advice` with `Why It Matters`, `Action Steps`, `Pitfalls to Avoid`, and a provenance footer.

### ⚡ Improvements

- **Deterministic Note Layout**: Both AI actions use Gemini native structured JSON output (`responseSchema`), while `renderAdviceNote()` owns the markdown layout so notes render consistently across models.
- **Kind-Aware Retry & 90 s Budget**: `generateContentWithRetry()` classifies failures by kind — retrying `429`/`5xx`/network/parse errors on the same model, advancing immediately on `404`/`400`/`504`/empty/`MAX_TOKENS` to the Flash Lite fallback chain (`gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`), and aborting immediately on `401`/`403` or safety blocks, all bounded by a 90-second total budget.
- **Non-Blocking Progress & Orphan Cleanup**: `AI Advice Note` reports progress via `app.context.setStatus` instead of a blocking modal alert, and automatically deletes newly created notes if `insertNoteContent` fails.
- **Zero External Runtime Imports**: Replaced the legacy dynamic `esm.run/@google/generative-ai` import with a self-contained Gemini v1beta REST `fetch` client.

### 🐛 Bug Fixes

- **Markdown & HTML Neutralization**: Added `escapeMarkdownInline()` across all untrusted note fields and footers so model/provider output cannot inject links, images, emphasis, or raw HTML tags into notes.
- **Parse-Inside-Attempt Retry & Tolerant JSON Extraction**: Moved structured JSON parsing inside the retry loop and added `{ ... }` boundary extraction fallback for prose-wrapped responses.
- **Abbreviation & Decimal-Safe Sentence Splitting**: Updated `toSentences()` in `lib/utils/markdown.js` so `e.g.` and decimals like `3.5` no longer fragment into broken bullets.
- **Defensive Option Parsing & CORS Diagnostics**: Validated `app.prompt` return arrays, explicitly coerced `keepSimple` booleans, checked `app.navigate()` return values, and surfaced actionable CORS diagnostics on network failures.

### 📚 Documentation

- **Full Documentation Suite**: Added [README.md](README.md), [CODE_DOCUMENTATION.md](CODE_DOCUMENTATION.md), [DESIGN_PHILOSOPHY.md](DESIGN_PHILOSOPHY.md), [SECURITY.md](SECURITY.md), and [ds.md](ds.md) code audit log.
- **Release & Video Assets**: Added GPL v3 [LICENSE](LICENSE), [SOCIAL_MEDIA.md](SOCIAL_MEDIA.md), and [youtube/PREP.md](youtube/PREP.md).

### 🏗️ Infrastructure & Maintenance

- **Test Suite & Bundling**: Added 78 unit and integration tests across 5 Jest suites (`test/*.test.js`), clean ESLint/Prettier checks, and the compiled IIFE bundle at [`build/get-advice.compiled.js`](build/get-advice.compiled.js).
