# Test Report — Get Advice (`anp-33-get-advice`)

| Metric | Result |
| :--- | :--- |
| Total test suites | 5 ✅ |
| Total tests | 54 |
| Passed | 54 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 9/10 |
| Regression Coverage | Yes |

## Test Suite Details

| Suite | Tests | Status | Coverage Focus |
| :--- | :---: | :---: | :--- |
| [`utils.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/utils.test.js) | 18 | ✅ Pass | Model catalog filtering, topic dropdown + custom override, `sanitizeInline`, HTTPS redirect guard, `datetime`, `markdown` |
| [`amplenote.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/amplenote.test.js) | 9 | ✅ Pass | `getApiKey`, `requireApiKey`, `alert`, `prompt`, `createNote`, UUID guards in `insertNoteContent`/`openNote`, `insertMarkdownOrFallback` |
| [`adviceSlip.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/adviceSlip.test.js) | 7 | ✅ Pass | Random & topic search, not-found notice, empty-advice fallback, `AbortError` timeout, non-HTTPS redirect rejection, HTTP/JSON errors |
| [`gemini.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/gemini.test.js) | 12 | ✅ Pass | Header-only API key auth, 401/429/safety errors, retry & Flash Lite fallback chain, fenced JSON & structured field normalization |
| [`plugin.test.js`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/plugin.test.js) | 8 | ✅ Pass | End-to-end `AdviceSlip` (`insertText`), `AI Advice` (`insertText`), and `AI Advice Note` (`appOption`) flows |

## Verification Notes
- Raw Jest output saved to [`get-advice.test.log`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/get-advice.test.log).
- Plaintext summary saved to [`get-advice.test.txt`](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-33-get-advice/test/get-advice.test.txt).
- Remember to commit the `test/` directory as the source of truth before bundling.
