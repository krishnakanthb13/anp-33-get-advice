# Test Report — Get Advice (`anp-33-get-advice`)

| Metric | Result |
| :--- | :--- |
| Total test suites | 5 ✅ |
| Total tests | 78 |
| Passed | 78 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 9/10 |
| Regression Coverage | Yes |

## Test Suite Details

| Suite | Tests | Status | Coverage Focus |
| :--- | :---: | :---: | :--- |
| [`utils.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/utils.test.js) | 25 | ✅ Pass | Model catalog filtering, topic dropdown + custom override, `sanitizeInline`, `escapeMarkdownInline`, `decodeHtmlEntities`, HTTPS redirect guard, `datetime`, markdown rendering + sentence splitting |
| [`amplenote.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/amplenote.test.js) | 13 | ✅ Pass | `getApiKey`, `requireApiKey`, `alert`, `prompt`, `createNote`, `deleteNote`, `setStatus`, UUID guards, `navigate` false handling, `insertMarkdownOrFallback` |
| [`adviceSlip.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/adviceSlip.test.js) | 9 | ✅ Pass | Random & topic search, not-found notice, empty-advice fallback, HTML entity decoding, `AbortError` timeout, non-HTTPS redirect, HTTP/JSON errors, CORS-aware failure message |
| [`gemini.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/gemini.test.js) | 18 | ✅ Pass | Header-only auth, retry-vs-fallback classification, 404/empty/timeout fallback, malformed-JSON retry, embedded-JSON extraction, structured field normalization |
| [`plugin.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/plugin.test.js) | 13 | ✅ Pass | End-to-end `AdviceSlip`, `AI Advice`, and `AI Advice Note` flows incl. option-shape guards, orphan-note cleanup, navigate failure, and non-blocking progress |

## Coverage added in this revision

- **Fallback semantics:** 404 model-not-found, empty/`MAX_TOKENS`, and timeout all advance to the next model; 401 stays terminal.
- **Parse-in-retry:** malformed structured JSON is retried; JSON embedded in prose is extracted.
- **Markdown/HTML safety:** `escapeMarkdownInline` unit tests plus `renderAdviceNote`/`formatAdviceMarkdown` hostile-payload tests.
- **Entity decoding:** named and numeric Advice Slip entities decode correctly.
- **Prompt-shape robustness:** string checkbox values and unexpected `app.prompt` shapes.
- **Write/navigation failures:** orphan-note deletion and `navigate` returning `false`.
- **Progress:** `setStatus` is used instead of a blocking "started" alert.
- **Sentence splitting:** `E.g.` and `3.5` no longer fragment into bullets.

## Verification Notes
- Raw Jest output saved to [`get-advice.test.log`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/get-advice.test.log).
- Plaintext summary saved to [`get-advice.test.txt`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/get-advice.test.txt).
- ESLint passes with 0 errors/warnings across `get-advice.js`, `lib/`, and `test/`.
- `build/get-advice.compiled.js` was regenerated with `node esbuild.js 33` and verified to contain the fixes.
- Remember to regenerate these artifacts after future test changes.
