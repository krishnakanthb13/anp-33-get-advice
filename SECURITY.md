# Security Audit — Get Advice (`anp-33-get-advice`)

**Date**: 2026-12-09
**Auditor**: Agent
**Scope**: `get-advice.js`, `lib/**/*.js`, `build/get-advice.compiled.js`

## Summary

| Severity | Count |
| --- | --- |
| 🔴 Critical | 0 |
| 🟠 High | 0 |
| 🟡 Warning | 0 |
| 🔵 Informational | 2 |
| 🟢 Passed | 12 |

No Critical or High findings. Two informational items remain: the plugin depends on
upstream CORS behavior (now surfaced with an actionable error), and the root
`npm audit` devDependency advisories have no impact on the dependency-free compiled bundle.

## Resolved in this revision

- **Markdown/HTML injection in rendered notes (was Warning).** `sanitizeInline()` only
  normalized whitespace/control characters, so provider text such as
  `![x](https://tracker/p.gif)` or `<img onerror=…>` reached GFM rendering. Every value
  embedded in note markdown now passes through `escapeMarkdownInline()`, which neutralizes
  links, images, emphasis, tables, and raw HTML. `sanitizeInline()` remains in place for
  alerts/topics, and Advice Slip HTML entities are decoded before sanitizing.
- **Fallback skipped for retired models and empty responses (was High).** `404`, `400`,
  timeouts, empty/`MAX_TOKENS` output, and malformed JSON now advance to the next model;
  `401`/`403` and safety blocks remain terminal. Structured JSON parsing moved inside the
  attempt loop so malformed payloads are retried.
- **Unbounded retry latency (was High).** Timeouts no longer retry the same model, and
  `GEMINI_TOTAL_BUDGET_MS` (90 s) caps one logical request across all models/attempts.
- **Orphaned empty notes / ignored navigation failures (was Low).** A failed content write
  best-effort deletes the newly created note; `app.navigate()` returning `false` is reported.

## Findings

### 🔴 Critical
- None.

### 🟠 High
- None.

### 🟡 Warning
- None.

### 🔵 Information
- **Upstream CORS dependency.** Plugin code runs in a sandboxed iframe/WebView and calls
  `generativelanguage.googleapis.com` and `api.adviceslip.com` directly. If a client blocks
  either via CORS, the request fails; the plugin now detects this and reports an actionable
  connection/CORS message. The Amplenote CORS proxy allowlist does not include these hosts,
  so no proxy fallback is available without a support request. Verify on web, desktop, and
  mobile.
- **Root `npm audit` devDependency advisories** (`glob` via `jest`/`ts-jest`). These are
  test/build-only; the compiled plugin has zero runtime npm dependencies.

### 🟢 Passed
- **No hardcoded secrets**: no `AIza`-style keys, `Bearer` tokens, or long alphanumeric literals
  in source or bundle.
- **API key is settings-driven**: read via `app.settings["Gemini API Key"]`.
- **API key sent as a header, never a query param**: `x-goog-api-key`; never logged or placed in URLs.
- **No `eval()` / `new Function()`** in source or bundle.
- **No DOM/HTML injection sinks**: no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `document.write`.
- **No dynamic code loading**: static module graph, bundled by esbuild.
- **HTTPS request & redirect verification**: `assertHttpsUrl()` validates Gemini URLs before send, and `assertSecureResponseUrl()` verifies redirected URLs on both providers.
- **Prompt & Markdown/HTML neutralization**: `buildStructuredAdvicePrompt()` and `buildInlineAdvicePrompt()` strip `<>` and wrap topics in `<topic>` tags; `escapeMarkdownInline()` is applied to every untrusted value embedded in note markdown (advice, context, steps, pitfalls, topic, model footer).
- **HTML entity decoding**: Advice Slip named/numeric entities decoded (bounded, no markup enabling).
- **URL parameter encoding**: `model` and Advice Slip `query` use `encodeURIComponent()`.
- **Gemini safety settings**: all four harm categories pinned to `BLOCK_LOW_AND_ABOVE`.
- **Bounded failure handling & rate limits**: per-attempt timeout (`withTimeout` on `response.json()`), `429` `Retry-After` cap (`15,000 ms`), 90 s total budget, terminal auth/safety handling, and zero `console.*` calls.
