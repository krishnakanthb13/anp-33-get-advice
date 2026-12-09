# Technical Architecture & Code Documentation: Get Advice

**Plugin Identifier**: `anp-33-get-advice`  
**API References**: [Advice Slip API](https://api.adviceslip.com), [Gemini API](https://ai.google.dev/api/generate-content)  
**Bundle Target**: `build/get-advice.compiled.js`

---

## 1. System Overview

Get Advice integrates two external providers behind three user-facing actions:

1. **Advice Slip Client** (`lib/api/adviceSlip.js`) — unauthenticated GET client supporting random advice (`/advice`) and topic search (`/advice/search/{topic}`), with a 12 s timeout and HTTPS redirect verification.
2. **Gemini Generation** (`lib/api/gemini.js`) — direct REST client for `generativelanguage.googleapis.com/v1beta` with structured JSON-schema output, status-aware retries, and Flash Lite fallback (`gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`).
3. **Deterministic Note Assembly** (`lib/utils/markdown.js`) — renders structured fields (`advice`, `context`, `steps`, `pitfalls`) into consistent Markdown without letting the model dictate formatting.

```text
                    Amplenote Editor
                           │
          ┌────────────────┴─────────────────┐
          ▼                                  ▼
   {insertText} menu                  {appOption} command
          │                                  │
    ┌─────┴──────┐                           ▼
    ▼            ▼                     prompt (model, topic,
AdviceSlip   AI Advice                 custom, keepSimple)
    │            │                           │
    ▼            │                           ▼
lib/api/         └──────────────▶ lib/api/gemini.js
adviceSlip.js                       (45 s abort)
 (12 s abort)                            │
    │                                    │
    └─────────────────┬──────────────────┘
                      ▼
         lib/utils/markdown.js + datetime.js
             (pure, no app.* calls)
                      │
          ┌───────────┴────────────┐
          ▼                        ▼
 insertMarkdownOrFallback   createNote + insertNoteContent
 (cursor insertion)         (tagged -reports/-ai-advice)
```

---

## 2. Module Reference

| Module | Responsibility |
| :--- | :--- |
| [`get-advice.js`](get-advice.js) | Slim entry point exporting `insertText` and `appOption` handlers. |
| [`lib/constants.js`](lib/constants.js) | Plugin name, tags, endpoints, `GEMINI_MODELS`, `ADVICE_TOPICS`, `buildTopicInputs()`, `resolveTopic()`, JSON schemas, and prompt builders. |
| [`lib/api/amplenote.js`](lib/api/amplenote.js) | Sole module touching `app.*`: `getApiKey`, `requireApiKey`, `alert`, `prompt`, `createNote`, `insertNoteContent`, `insertMarkdownOrFallback`, `openNote`. |
| [`lib/api/gemini.js`](lib/api/gemini.js) | `generateContent`, `generateContentWithRetry`, `generateStructuredAdvice`, `generateStructuredFields`. |
| [`lib/api/adviceSlip.js`](lib/api/adviceSlip.js) | `fetchAdviceSlip(topic, random)` with timeout, JSON validation, and `assertSecureResponseUrl`. |
| [`lib/features/adviceSlip.js`](lib/features/adviceSlip.js) | `runAdviceSlip(app)` — prompts for optional topic, fetches Advice Slip, inserts at cursor. |
| [`lib/features/inlineAiAdvice.js`](lib/features/inlineAiAdvice.js) | `runInlineAiAdvice(app)` — generates one concise advice item with Gemini and inserts at cursor. |
| [`lib/features/aiAdvice.js`](lib/features/aiAdvice.js) | `runAiAdvice(app)` — collects model/topic/custom/brevity options, generates structured note, creates & opens note. |
| [`lib/utils/security.js`](lib/utils/security.js) | `sanitizeInline()`, `trimText()`, `assertSecureResponseUrl()`. |
| [`lib/utils/datetime.js`](lib/utils/datetime.js) | `formatStamp()`, `buildNoteTitle()`. |
| [`lib/utils/markdown.js`](lib/utils/markdown.js) | `formatAdviceMarkdown()`, `renderAdviceNote()`, `buildAdviceNoteMarkdown()`. |
