# Test Report — Get Advice (`anp-33-get-advice`)

| Metric              | Result |
| :------------------ | :----- |
| Total test suites   | 5 ✅   |
| Total tests         | 78     |
| Passed              | 78 ✅  |
| Failed              | 0 ✅   |
| Skipped             | 0 ✅   |
| Execution time      | 13.231 s |
| Confidence Score    | 9/10   |
| Regression Coverage | Yes    |

## Suite Breakdown

| Suite | Status | Focus |
| :--- | :---: | :--- |
| `test/amplenote.test.js` | PASS | `getApiKey`, `requireApiKey`, `setStatus`, `deleteNote`, `insertMarkdownOrFallback` (zero console calls), `openNote` |
| `test/utils.test.js` | PASS | `sanitizeInline`, `escapeMarkdownInline`, `decodeHtmlEntities`, `assertSecureResponseUrl`, markdown rendering |
| `test/adviceSlip.test.js` | PASS | Random & topic search, HTML entity decoding, timeout, CORS/network errors, redirect check |
| `test/gemini.test.js` | PASS | `kindForStatus`, `shouldTryNextModel`, `parseRetryAfter`, `withTimeout`, 90s budget, structured JSON |
| `test/plugin.test.js` | PASS | End-to-end `AdviceSlip`, `AI Advice`, and `AI Advice Note` flows, `coerce.js`, `deleteNote` rollback |

## Notes
- Raw Jest verbose log: [`get-advice.test.log`](get-advice.test.log)
- Plaintext summary: [`get-advice.test.txt`](get-advice.test.txt)
