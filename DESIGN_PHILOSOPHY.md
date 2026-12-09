# Design Philosophy: Get Advice (`anp-33-get-advice`)

## 1. Core Principles

### 1.1 Zero External Runtime Dependencies
The legacy implementation dynamically imported `@google/generative-ai` from `esm.run` at runtime. Replacing it with a direct `fetch` client against the Gemini REST API (`generativelanguage.googleapis.com/v1beta`) eliminates external CDN availability risks, keeps the bundle self-contained, and enables strict `AbortController` timeouts across both headers and body reads.

### 1.2 Structured Output Over Freeform Markdown
Asking an LLM for raw Markdown produces inconsistent headings, lists, and lengths across models—especially when falling back between model variants. Instead, `AI Advice Note` enforces `responseSchema` (`EXTENDED_ADVICE_SCHEMA`) so the model returns four clean fields (`advice`, `context`, `steps`, `pitfalls`), and `lib/utils/markdown.js` owns 100% of the note layout.

### 1.3 Resolving Placeholders Before Prompting
Selecting `Random Topic` or leaving `Custom…` empty in the topic dropdown never sends `"Random Topic"` or `"custom"` to Gemini. `resolveTopic()` resolves placeholders to a concrete subject from `ADVICE_TOPICS` (e.g., `Resilience`, `Clarity`, `Deep Work`), while any non-empty custom requirement overrides the dropdown.

### 1.4 Status-Aware Retries & Flash Lite Fallback
Transient overload (`503`), rate limits (`429`), and network failures retry and fall back through `GEMINI_FLASH_LITE_CHAIN` (`gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`). Hard failures (`401`, `403`, safety blocks) abort immediately so users get fast, actionable feedback without burning quota.

### 1.5 Defense-in-Depth on All Untrusted Text
All third-party API payloads (Advice Slip), model outputs (Gemini), and free-text user inputs pass through `sanitizeInline()` to strip control/bidi characters, collapse newlines, and enforce length caps before reaching note Markdown or `app.alert` dialogs.
