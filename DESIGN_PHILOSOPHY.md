# Design Philosophy: Get Advice (`anp-33-get-advice`)

## 1. Core Principles

### 1.1 Zero External Runtime Dependencies
The legacy implementation dynamically imported `@google/generative-ai` from `esm.run` at runtime. Replacing it with a direct `fetch` client against the Gemini REST API (`generativelanguage.googleapis.com/v1beta`) eliminates external CDN availability risks, keeps the bundle self-contained, and enables strict `AbortController` timeouts across both headers and body reads.

### 1.2 Structured Output Over Freeform Markdown
Asking an LLM for raw Markdown produces inconsistent headings, lists, and lengths across models—especially when falling back between model variants. Instead, `AI Advice Note` enforces `responseSchema` (`EXTENDED_ADVICE_SCHEMA`) so the model returns four clean fields (`advice`, `context`, `steps`, `pitfalls`), and `lib/utils/markdown.js` owns 100% of the note layout.

### 1.3 Resolving Placeholders Before Prompting
Selecting `Random Topic` or leaving `Custom…` empty in the topic dropdown never sends `"Random Topic"` or `"custom"` to Gemini. `resolveTopic()` resolves placeholders to a concrete subject from `ADVICE_TOPICS` (e.g., `Resilience`, `Clarity`, `Deep Work`), while any non-empty custom requirement overrides the dropdown.

### 1.4 Retry vs. Fallback, Bounded by a Budget
Failures are classified by *kind*, not just status. Throttling (`429`), transient server errors (`5xx`), network failures, and malformed structured JSON retry the **same** model. A retired/unknown model (`404`), a bad request (`400`), a timeout (`504`), or an empty/`MAX_TOKENS` response advances to the **next** model in `GEMINI_FLASH_LITE_CHAIN` (`gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`). Auth (`401`/`403`) and safety blocks are terminal so users get fast, actionable feedback without burning quota. Structured JSON is parsed *inside* the attempt loop, so an unparseable payload is retried instead of aborting the chain. `GEMINI_TOTAL_BUDGET_MS` (90 s) caps the whole operation across all models and attempts.

### 1.5 Defense-in-Depth on All Untrusted Text
All third-party API payloads (Advice Slip), model outputs (Gemini), and free-text user inputs pass through `sanitizeInline()` to strip control/bidi characters, collapse newlines, and enforce length caps before reaching note Markdown or `app.alert` dialogs. Advice Slip entities are decoded first. Because `sanitizeInline()` intentionally does not alter Markdown (it is also used for alerts and topics), every value embedded in a note is additionally passed through `escapeMarkdownInline()`, which escapes links, images, emphasis, tables, and raw HTML so provider/model output cannot inject active content.
