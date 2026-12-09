# Code Audit & Integrity Review — `anp-33-get-advice`

**Status:** ✅ Complete — all findings fixed or mitigated
**Date opened:** 2026-12-09 · **Date completed:** 2026-12-09
**Scope:** `get-advice.js`, `lib/**/*.js`, `build/get-advice.compiled.js`, `test/**`, docs
**Method:** full source read-through, Amplenote API contract cross-check against `amplenote_references/`, bundle-vs-source parity check, `jest`, `eslint`, and ad-hoc probes against the real modules.

---

## 0. Final verification

| Check | Before | After |
| :--- | :--- | :--- |
| Tests | 54/54 (5 suites) | **78/78 (5 suites)** |
| ESLint (`get-advice.js`, `lib`, `test`) | clean | **clean (0/0)** |
| Bundle vs source | in sync | **regenerated, in sync, syntax-checked** |
| Retry/fallback correctness | partial | **verified by tests + probe** |
| Markdown/HTML neutralization | absent | **verified by tests + probe** |

Post-fix probe (real modules, stubbed `fetch`):

```text
404 primary -> fallback: OK -> "fallback worked"          calls: 2
MAX_TOKENS primary -> fallback: OK -> "second worked"     calls: 2
malformed JSON -> retried: OK -> {"advice":"ok"}          calls: 2
timeout -> next model: OK -> "after timeout"              calls: 2
escapeMarkdownInline("![x](https://evil) <b>hi</b>")
  => "\\!\\[x\\]\\(https://evil\\) &lt;b&gt;hi&lt;/b&gt;"
renderAdviceNote split => "E.g. this is fine." / "Version 3.5 shipped." / "Done\!"
```

---

## 1. Findings & disposition

| ID | Severity | Finding | Status |
| :--- | :--- | :--- | :--- |
| F1 | High | Fallback skipped for 404 / empty / `MAX_TOKENS` | ✅ Fixed |
| F2 | High | Structured-JSON parse outside retry loop | ✅ Fixed |
| F3 | Medium | Markdown/HTML not neutralized in notes | ✅ Fixed |
| F4 | Medium | Worst-case ~4.5 min latency | ✅ Fixed |
| F5 | Medium | Sentence splitter breaks `e.g.` / `3.5` | ✅ Fixed |
| F6 | Low/Med | Fragile positional prompt parsing / checkbox coercion | ✅ Fixed |
| F7 | Low | Direct-fetch CORS/runtime assumption | 🟡 Mitigated (diagnostics + docs) |
| F8 | Low | Orphaned empty note on write failure | ✅ Fixed |
| F9 | Low | `navigate` result ignored / `local-` UUID | ✅ Fixed |
| F10 | Low | Advice Slip HTML entities rendered literally | ✅ Fixed |
| F11 | Low | Blocking modal alerts / no progress | ✅ Fixed |
| F12 | Low | Hard-coded model catalog / external drift | 🟡 Mitigated (documented + fallback) |
| F13 | Low | `403` always described as a bad key | ✅ Fixed |
| F14 | Low | Duplicated error-alert logic | ✅ Fixed |
| F15 | Low | `parseJsonObject` only tolerant of boundary fences | ✅ Fixed |

---

## 2. What changed

### F1 — Fallback now actually falls back
**File:** `lib/api/gemini.js`
- Added `GeminiError.kind` (derived from status or supplied explicitly) and `shouldTryNextModel()`.
- Retry policy is now split:
  - **Retry same model:** `network`, `429`, `5xx`, `parse` (malformed JSON).
  - **Advance to next model:** `404` model-not-found, `400`, `504` timeout, `empty` (`MAX_TOKENS`/no text).
  - **Terminal:** `401`/`403` auth and `safety` blocks.
- Final aggregate error keeps the last error's `status`/`kind` and no longer claims every failure was "overloaded or rate limited".
- Empty-response throws now carry `kind` (`empty` or `safety`).

### F2 + F15 — Parse inside the retry loop, with tolerant extraction
**File:** `lib/api/gemini.js`
- `generateContentWithRetry({ parse })` runs the parser/validator inside the attempt loop, so malformed output is retried/fallen back instead of aborting.
- `generateStructuredAdvice` / `generateStructuredFields` pass their parsing as the `parse` callback.
- `parseJsonObject()` still strips code fences, then falls back to slicing the first `{` … last `}` to recover JSON embedded in prose.

### F3 + F10 — Markdown/HTML safety + entity decoding
**Files:** `lib/utils/security.js`, `lib/utils/markdown.js`, `lib/api/adviceSlip.js`, `lib/utils/index.js`
- New `escapeMarkdownInline()` escapes `\ ` `` ` `` `* _ [ ] ( ) # ! | ~`, and converts `& < >` to entities. Applied to advice, context, steps, pitfalls, heading, topic footer, and model footer in `formatAdviceMarkdown` / `renderAdviceNote` / `buildAdviceNoteMarkdown`.
- `sanitizeInline()` remains for alerts/topics (it must not add backslashes to dialog text).
- New `decodeHtmlEntities()` (named + numeric, bounded) applied to Advice Slip payloads before sanitizing.

### F4 — Bounded latency
**Files:** `lib/constants.js`, `lib/api/gemini.js`
- Added `GEMINI_TOTAL_BUDGET_MS = 90000`.
- Each attempt's timeout is clamped to the remaining budget; the loop stops when the budget is exhausted.
- Timeouts (`504`) advance to the next model instead of re-waiting the same one.

### F5 — Sentence splitting
**File:** `lib/utils/markdown.js`
- Replaced the naive `/[^.!?]*[.!?]+/` split with a boundary scan that only splits when punctuation is followed by whitespace **and** a capitalized word/digit/quote/bracket. `E.g.`, `3.5`, and similar no longer fragment.

### F6 — Robust option parsing
**File:** `lib/features/aiAdvice.js`
- `collectOptions()` now rejects non-array/short prompt results with a clear error.
- `keepSimple` is coerced explicitly (`=== true || === "true"`), so a string `"false"` can no longer turn brevity on.
- Model value is validated as a non-empty string before falling back to the default.

### F7 — CORS/runtime diagnostics (mitigated)
**Files:** `lib/api/gemini.js`, `lib/api/adviceSlip.js`, `README.md`, `SECURITY.md`
- Network failures that look like CORS (`TypeError`, "Failed to fetch", "Load failed", "NetworkError") now produce a specific "this client may be blocking the request (CORS)" message.
- Documented that both upstream hosts must allow CORS for the plugin sandbox (and that Amplenote's CORS proxy allowlist does not include them). This item cannot be fully closed from plugin code and needs runtime verification on web/desktop/mobile.

### F8 — Orphan-note cleanup
**Files:** `lib/api/amplenote.js`, `lib/features/aiAdvice.js`
- New `deleteNote(app, uuid)` wrapper.
- If `createNote` succeeds but `insertNoteContent` fails, the plugin best-effort deletes the empty note and reports whether cleanup succeeded.

### F9 — Navigation result + encoding
**File:** `lib/api/amplenote.js`
- `openNote()` now checks the boolean returned by `app.navigate()` and throws a friendly "saved but could not be opened" error on `false`; the UUID is URL-encoded.

### F11 — Non-blocking progress
**Files:** `lib/api/amplenote.js`, `lib/features/aiAdvice.js`
- New `setStatus(app, message)` wrapper (best effort, never throws).
- Removed the blocking "Operation has started" alert; generation/saving now report through `app.context.setStatus`, leaving a single final alert.

### F12 — Model catalog drift (mitigated)
**Files:** `lib/constants.js`, `README.md`, `DESIGN_PHILOSOPHY.md`
- Documented the catalog as a mirror of Google's model docs with an explicit "verify on update" note.
- A retired model now degrades gracefully via F1 instead of hard-failing.

### F13 — `403` messaging
**File:** `lib/api/gemini.js`
- `401` still means "check the API key"; `403` now says the request was rejected and to check the key **and** project access to the model.

### F14 — Shared error helper
**Files:** `lib/features/errors.js` (new), `lib/features/index.js`, all three feature handlers
- `alertError(app, summary, err)` centralizes sanitize + length cap + `preface`; the duplicated blocks are gone.

---

## 3. Files touched

| File | Change |
| :--- | :--- |
| `lib/constants.js` | `GEMINI_TOTAL_BUDGET_MS`; retry/fallback docs; model-catalog note. |
| `lib/utils/security.js` | `escapeMarkdownInline()`, `decodeHtmlEntities()`. |
| `lib/utils/index.js` | Export the two new helpers. |
| `lib/utils/markdown.js` | Escape all untrusted values; fixed `toSentences()`. |
| `lib/api/gemini.js` | Kind-aware retry/fallback, parse-in-loop, budget, 403 text, CORS-aware network error. |
| `lib/api/adviceSlip.js` | Entity decoding + CORS-aware network error. |
| `lib/api/amplenote.js` | `setStatus()`, `deleteNote()`, `openNote()` boolean check. |
| `lib/api/index.js` | Export `setStatus`, `deleteNote`. |
| `lib/features/errors.js` | **New** shared `alertError()`. |
| `lib/features/index.js` | Export `alertError`. |
| `lib/features/adviceSlip.js` | Use `alertError`. |
| `lib/features/inlineAiAdvice.js` | Use `alertError`. |
| `lib/features/aiAdvice.js` | Robust options, non-modal progress, orphan cleanup, `alertError`. |
| `test/*.test.js` | +24 tests (54 → 78) covering every fix. |
| `build/get-advice.compiled.js` | Regenerated (`node esbuild.js 33`), syntax-checked. |
| `README.md`, `SECURITY.md`, `CODE_DOCUMENTATION.md`, `DESIGN_PHILOSOPHY.md`, `test/get-advice.test.*` | Updated to match behavior and new test counts. |

---

## 4. Tests added (54 → 78)

- **gemini:** 404 fallback, empty/`MAX_TOKENS` fallback, timeout advances without retry, malformed-JSON retry, embedded-JSON extraction, `shouldTryNextModel` classifications, 403 message, timeout-not-retryable.
- **utils:** `escapeMarkdownInline` (images/links/HTML/newlines), `decodeHtmlEntities` (named/numeric/unknown), hostile payloads through `renderAdviceNote`/`formatAdviceMarkdown`, abbreviation/decimal sentence splitting.
- **amplenote:** `deleteNote` validation, `setStatus` (present/no-op/throwing), `openNote` on `navigate === false`.
- **adviceSlip:** HTML entity decoding, CORS/network error message.
- **plugin:** string `"false"` checkbox, unexpected prompt shape, orphan-note deletion on write failure, `navigate` false alert, `setStatus` progress and absence of the started alert.

All 78 pass; ESLint is clean.

---

## 5. Residual notes (not code defects)

- **CORS is environmental.** The plugin calls the providers directly from the sandbox. Verify on web, desktop, and mobile. If a client blocks either host, the new error message points at the cause; a proxy allowlist change would require Amplenote support.
- **Model IDs / quotas are external facts.** They are valid in this timeline (`gemini-3.1-flash-lite`, `3.5-flash-lite`, `3.8-flash`, `3.6-flash`, `4-hydrogen`, `3-flash-preview`), but labels such as RPM/RPD and shutdown dates will drift. Update `GEMINI_MODELS` from Google's docs; the fallback logic makes retirement survivable.
- **Committed test artifacts** (`test/get-advice.test.{log,md,txt}`) were regenerated for this revision. Regenerate them after future test changes (or ignore them) to avoid drift.
- **`sanitizeInline()` intentionally leaves Markdown intact** because it also feeds `app.alert`/topic UI. Note-rendering safety comes from `escapeMarkdownInline()`, applied at the markdown boundary.

---

## 6. Definition of done — checklist

- [x] F1 fallback covers 404 / empty / `MAX_TOKENS`
- [x] F2 structured parsing retried
- [x] F3 Markdown/HTML escaped in notes
- [x] F4 total 90 s budget + no timeout re-retry
- [x] F5 abbreviation/decimal-safe sentence splitting
- [x] F6 defensive option parsing + explicit checkbox coercion
- [x] F7 CORS-aware diagnostics + docs (environmental verification noted)
- [x] F8 orphan-note cleanup
- [x] F9 `navigate` boolean handled + UUID encoded
- [x] F10 HTML entities decoded
- [x] F11 non-blocking progress
- [x] F12 catalog drift documented; graceful fallback verified
- [x] F13 403 message corrected
- [x] F14 shared `alertError`
- [x] F15 tolerant JSON extraction
- [x] Tests updated (78/78)
- [x] Lint clean
- [x] Bundle rebuilt and verified
- [x] README / SECURITY / CODE_DOCUMENTATION / DESIGN_PHILOSOPHY / test reports updated

---

## Cross-Plugin Sync Pass (2026-12-09 · `v0.0.14`–`v0.0.18`)

Hardened `anp-33-get-advice` with thinking-token filtering, accurate fallback model attribution, `<topic>` prompt isolation, `Retry-After` / body-read timeouts, prompt coercion, zero-console parity, and local package tooling:

- **Gemini Client & Provenance Fixes (`v0.0.14`):**
  - Added `part?.thought !== true` filtering in `extractText()` (`lib/api/gemini.js`) so thinking summaries never leak into JSON parsing.
  - Added `onModelUsed` tracking in `generateContentWithRetry()` and updated `lib/features/aiAdvice.js` so the note footer records `${modelUsed} (fallback from ${options.model})` when a backup model succeeds instead of logging the originally requested model.
  - Added `assertHttpsUrl(url)` pre-fetch validation, `GEMINI_MAX_RETRY_DELAY_MS` (`15,000 ms`), `parseRetryAfter()` (`429` `Retry-After` seconds/HTTP-date), and `withTimeout(response.json(), remaining)` body-read guard.
- **Prompt, Coercion & Host Parity (`v0.0.14`–`v0.0.15`):**
  - Added `<topic>` tag prompt-injection isolation (`<>` stripped + subject-matter-only instruction) in `buildStructuredAdvicePrompt()` and `buildInlineAdvicePrompt()` (`lib/constants.js`).
  - Added `lib/utils/coerce.js` (`normalizePromptResult`, `toBoolean`) in `aiAdvice.js` while preserving the `OPTION_INPUT_COUNT` shape guard.
  - Removed `console.error` from `insertMarkdownOrFallback()` in `lib/api/amplenote.js` for zero-console parity, and added local `package.json` with scoped `build` and `test` scripts.
- **Verification (`v0.0.16`–`v0.0.18`):**
  - Verified **5 suites / 78 tests passing**, ESLint clean, `build/get-advice.compiled.js` rebuilt, and `CODE_DOCUMENTATION.md`, `SECURITY.md`, and `test/get-advice.test.{log,md,txt}` updated.

### Sync Checklist (Phases 1–3)

#### Phase 1: Critical Reliability & Bug Fixes (Completed)
- [x] **`anp-30`**: Add `warrantsModelFallback` (404 & 400 "not found/supported") to `lib/api/gemini.js`.
- [x] **`anp-30` & `anp-31`**: Add `GEMINI_TOTAL_TIMEOUT_MS` / `totalBudgetMs` (90s) deadline + `Math.min(perAttemptTimeoutMs, remaining)` to `generateContentWithRetry`.
- [x] **`anp-30` & `anp-33`**: Add `part?.thought !== true` filter to `extractText` in `lib/api/gemini.js`.
- [x] **`anp-30` & `anp-33`**: Log `${modelUsed} (fallback from ${options.model})` in the note footer when fallback occurs.
- [x] **`anp-32`**: Fix `buildInputNotices` to count `Array.from(sanitizeInline(custom, Number.MAX_SAFE_INTEGER)).length` instead of UTF-16 `.length`.

#### Phase 2: Transport, Security & Coercion Parity (Completed)
- [x] **`anp-30`, `anp-31`, `anp-33`**: Port `withTimeout(response.json(), remaining)` and `parseRetryAfter` (429 `Retry-After` header) from `anp-32`.
- [x] **`anp-30`, `anp-31`, `anp-32`**: Exclude `504` from same-model retry so timeouts advance immediately to the next model (from `anp-33`).
- [x] **`anp-30`, `anp-31`, `anp-33`**: Port `lib/utils/coerce.js` (`normalizePromptResult` + `toBoolean`) and `requireAppMethod` + `assertHttpsUrl` from `anp-32`.
- [x] **`anp-30` & `anp-33`**: Add `<topic>` tag wrapping + `<>` stripping + anti-injection instruction to prompt builders (from `anp-31`/`anp-32`).
- [x] **`anp-30`, `anp-31`, `anp-32`**: Standardize Markdown escaping (`escapeMarkdownInline` in `anp-30`/`anp-32`/`anp-33`, and `escapeMarkdown(safeModel)` in `anp-31`).

#### Phase 3: UX & Workspace Polish (Completed)
- [x] **`anp-30`, `anp-31`, `anp-32`**: Replace blocking modal `alert(STATUS_MESSAGES.started)` with non-blocking `setStatus(app, ...)` and add `deleteNote` rollback on failed `insertNoteContent` (from `anp-33`).
- [x] **`anp-30`, `anp-31`, `anp-32`**: Add `encodeURIComponent(safeUuid)` in `openNote` (from `anp-33`).
- [x] **`anp-33`**: Remove `console.error` from `amplenote.js` for zero-console parity.
- [x] **`anp-31`, `anp-32`, `anp-33`**: Add local `package.json` (matching `anp-30`) so `npm test` / `npm run build` work cleanly per folder.
- [x] **All 4**: Update docs (`CODE_DOCUMENTATION.md`, `SECURITY.md`, `README.md`, `DESIGN_PHILOSOPHY.md`), test logs/reports (`.test.{log,md,txt}`), and compiled bundles (`build/*.compiled.js`).
