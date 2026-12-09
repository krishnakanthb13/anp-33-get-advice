# Technical Architecture & Code Documentation: Get Advice

**Plugin Identifier**: `anp-33-get-advice`  
**API References**: [Advice Slip API](https://api.adviceslip.com), [Gemini API](https://ai.google.dev/api/generate-content)  
**Bundle Target**: `build/get-advice.compiled.js`

---

## 1. System Overview

Get Advice integrates two external providers behind three user-facing actions:

1. **Advice Slip Client** (`lib/api/adviceSlip.js`) — unauthenticated GET client supporting random advice (`/advice`) and topic search (`/advice/search/{topic}`), with a 12 s timeout and HTTPS redirect verification.
2. **Gemini Generation** (`lib/api/gemini.js`) — direct REST client for `generativelanguage.googleapis.com/v1beta` with structured JSON-schema output, kind-aware retry/fallback (`gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`), parse-inside-attempt validation, and a 90 s total budget.
3. **Deterministic Note Assembly** (`lib/utils/markdown.js`) — renders structured fields (`advice`, `context`, `steps`, `pitfalls`) into consistent Markdown without letting the model dictate formatting, and Markdown/HTML-escapes every untrusted value.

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
adviceSlip.js                 (45 s/attempt, 90 s budget)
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
| [`lib/constants.js`](lib/constants.js) | Plugin name, tags, endpoints, `GEMINI_MODELS`, `GEMINI_MAX_RETRY_DELAY_MS`, `ADVICE_TOPICS`, `buildTopicInputs()`, `resolveTopic()`, JSON schemas, and `<topic>`-isolated prompt builders. |
| [`lib/api/amplenote.js`](lib/api/amplenote.js) | Sole module touching `app.*` (zero `console.*` calls): `getApiKey`, `requireApiKey`, `alert`, `setStatus`, `prompt`, `createNote`, `insertNoteContent`, `deleteNote`, `insertMarkdownOrFallback`, `openNote` (checks the `navigate` boolean). |
| [`lib/api/gemini.js`](lib/api/gemini.js) | `GeminiError`, `isRetryable`, `shouldTryNextModel`, `parseRetryAfter`, `extractText` (skips `thought: true`), `generateContent` (`assertHttpsUrl` + `withTimeout` on `response.json()`), `generateContentWithRetry` (parse-inside-attempt, `onModelUsed`, 90 s budget), `generateStructuredAdvice`, `generateStructuredFields`. |
| [`lib/api/adviceSlip.js`](lib/api/adviceSlip.js) | `fetchAdviceSlip(topic, random)` with timeout, entity decoding, JSON validation, CORS-aware errors, and `assertSecureResponseUrl`. |
| [`lib/features/errors.js`](lib/features/errors.js) | `alertError(app, summary, err)` — shared sanitized failure alert used by every feature. |
| [`lib/features/adviceSlip.js`](lib/features/adviceSlip.js) | `runAdviceSlip(app)` — prompts for optional topic, fetches Advice Slip, inserts at cursor. |
| [`lib/features/inlineAiAdvice.js`](lib/features/inlineAiAdvice.js) | `runInlineAiAdvice(app)` — generates one concise advice item with Gemini and inserts at cursor. |
| [`lib/features/aiAdvice.js`](lib/features/aiAdvice.js) | `runAiAdvice(app)` — normalizes options via `coerce.js`, reports non-modal progress, generates structured note (recording actual `modelUsed` in footer), creates/opens note, and removes the note if the write fails. |
| [`lib/utils/security.js`](lib/utils/security.js) | `sanitizeInline()`, `escapeMarkdownInline()`, `decodeHtmlEntities()`, `trimText()`, `assertHttpsUrl()`, `assertSecureResponseUrl()`. |
| [`lib/utils/coerce.js`](lib/utils/coerce.js) | `toBoolean()` and `normalizePromptResult()` for defensive `app.prompt` response handling. |
| [`lib/utils/datetime.js`](lib/utils/datetime.js) | `formatStamp()`, `buildNoteTitle()`. |
| [`lib/utils/markdown.js`](lib/utils/markdown.js) | `formatAdviceMarkdown()`, `renderAdviceNote()`, `buildAdviceNoteMarkdown()` — escape untrusted values and split prose without breaking abbreviations/decimals. |

---

## 3. Failure Policy (Gemini)

`generateContentWithRetry()` classifies each failure with `GeminiError.kind` and decides
whether to retry the same model, advance to the next model, or stop:

| Failure | Kind | Same model retry? | Next model? |
| :--- | :--- | :---: | :---: |
| Network failure (`fetch` rejected / CORS) | `network` | ✅ | ✅ |
| `429` rate limit | `rate-limit` | ✅ | ✅ |
| `500`/`502`/`503` | `transient` | ✅ | ✅ |
| Malformed / unparseable structured JSON | `parse` | ✅ | ✅ |
| `504` timeout | `timeout` | ❌ | ✅ |
| `404` model not found | `model-not-found` | ❌ | ✅ |
| `400` bad request | `bad-request` | ❌ | ✅ |
| Empty / `MAX_TOKENS` output | `empty` | ❌ | ✅ |
| `401`/`403` | `auth` | ❌ | ❌ (terminal) |
| Safety block / `RECITATION` | `safety` | ❌ | ❌ (terminal) |

The whole call is bounded by `GEMINI_TOTAL_BUDGET_MS` (90 s); each attempt's timeout is
clamped to the remaining budget. Structured parsing runs inside the attempt loop, so a
bad payload is retried rather than aborting the chain.
