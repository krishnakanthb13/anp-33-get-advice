# Social Media Release Drafts

## Title
Released: Get Advice v0.0.13

## LinkedIn
Just shipped Get Advice v0.0.13 for Amplenote, an open-source plugin that brings both quick Advice Slip lookups and structured Gemini AI advice notes directly into your editor.

Get Advice separates quick inspiration from deep reflection into two workflows:

1. Instant cursor insertion (insertText):
- AdviceSlip lets you enter an optional topic (or leave it blank for random) and inserts a clean blockquote from api.adviceslip.com with no API key required.
- AI Advice picks a concrete topic behind the scenes and inserts a concise, Gemini-generated piece of advice at your cursor in one action.

2. Structured AI Advice Notes (appOption):
- AI Advice Note lets you choose your Gemini model, select from 23 built-in topics or type a custom requirement, and toggle Keep It Simple for concise or detailed output.
- Instead of letting the model invent arbitrary markdown formatting, the plugin enforces strict JSON schemas (advice, context, steps, and pitfalls) and renders a consistent note tagged -reports/-ai-advice.

Under the hood, v0.0.13 replaces legacy external CDN imports with a self-contained Gemini REST client featuring kind-aware retries, Flash Lite fallback, a 90-second total budget, Markdown/HTML escaping on untrusted fields, orphan-note cleanup on write errors, and 78 passing Jest tests.

1-Click Install:
https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP

Watch the walkthrough video:
https://youtu.be/GxN3LphzPfQ

Explore the source code, architecture docs, and compiled bundle on GitHub:
https://github.com/krishnakanthb13/anp-33-get-advice

#OpenSource #Dev #Update #Amplenote #Productivity #PKM #JavaScript #GeminiAI

---

## Twitter/X
Get Advice v0.0.13 for Amplenote 🚀

Free AdviceSlip lookups + Gemini AI advice & structured action-step notes (-reports/-ai-advice).

78 tests passing, self-contained bundle, zero external runtime imports.

Install: https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP
Video: https://youtu.be/GxN3LphzPfQ
GitHub: https://github.com/krishnakanthb13/anp-33-get-advice

#Amplenote #OpenSource

---

## Bluesky
Get Advice v0.0.13 for Amplenote is out!

Includes one-click AdviceSlip lookups (no API key needed), inline Gemini AI Advice, and structured AI Advice Notes with model selection, topic dropdowns, custom prompts, and 78 passing tests.

Install: https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP
Video: https://youtu.be/GxN3LphzPfQ
https://github.com/krishnakanthb13/anp-33-get-advice

---

## Mastodon
Released Get Advice v0.0.13 for #Amplenote!

- AdviceSlip (insertText): Random or topic-searched advice with zero setup.
- AI Advice (insertText): Instant Gemini advice at your cursor.
- AI Advice Note (appOption): Model picker, 23 topics + custom override, Keep It Simple toggle, and deterministic Markdown notes under -reports/-ai-advice.

Self-contained bundle, kind-aware retry/fallback, Markdown/HTML escaping, and 78 Jest tests.

Install: https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP
Video: https://youtu.be/GxN3LphzPfQ
https://github.com/krishnakanthb13/anp-33-get-advice #OpenSource #PKM #JavaScript

---

## Reddit
**Suggested Subreddits:** `r/Amplenote`, `r/NoteTaking`, `r/PKM`, `r/Productivity`, `r/javascript`, `r/SideProject`

**Suggested Title:** `Show r/Amplenote: Get Advice v0.0.13 — Free AdviceSlip lookups + structured Gemini AI Advice Notes`

Hey everyone! I just released **Get Advice v0.0.13** (`anp-33-get-advice`), a modular open-source Amplenote plugin for quick advice at the cursor and structured AI reflection notes.

### What it does
- **AdviceSlip (`insertText`)**: Prompts for an optional topic (leave blank for random), queries `api.adviceslip.com`, decodes HTML entities, and inserts a clean blockquote at your cursor—no API key required.
- **AI Advice (`insertText`)**: Picks a concrete topic at random and inserts a concise Gemini-generated piece of advice at your cursor with zero dialog friction.
- **AI Advice Note (`appOption`)**: Lets you pick a Gemini model (`gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.8-flash`, or `gemini-3-flash-preview`), choose from 23 built-in topics or enter a custom requirement, and toggle **Keep It Simple**. It writes a structured note tagged `-reports/-ai-advice` with **Why It Matters**, **Action Steps**, and **Pitfalls to Avoid**.

### Technical highlights
- **Deterministic Markdown over raw LLM prose**: Gemini returns strict JSON via `responseSchema`, and the plugin renders and Markdown/HTML-escapes every field itself so note layout never drifts across models.
- **Kind-aware retries & 90 s total budget**: Retries transient/rate-limit/parse errors, advances immediately on `404`/`400`/`504`/`MAX_TOKENS` to the Flash Lite fallback chain, and aborts immediately on auth or safety blocks.
- **Self-contained & tested**: Zero external CDN imports, non-blocking `setStatus` progress, orphan-note cleanup if note writing fails, and 78 passing Jest tests across 5 suites.

- **1-Click Install:** https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP
- **Video Walkthrough:** https://youtu.be/GxN3LphzPfQ
- **Source, docs & compiled bundle:** https://github.com/krishnakanthb13/anp-33-get-advice
