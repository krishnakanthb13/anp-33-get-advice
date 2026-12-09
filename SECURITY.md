# Security Audit — Get Advice (`anp-33-get-advice`)

**Date**: 2026-12-09
**Auditor**: Agent
**Scope**: `get-advice.js`, `lib/**/*.js`, `build/get-advice.compiled.js`

## Summary

| Severity | Count |
| --- | --- |
| 🔴 Critical | 0 |
| 🟡 Warning | 1 |
| 🟢 Passed | 10 |

No Critical findings. One Warning from root `npm audit` (moderate-severity devDependency advisories in `glob`/`jest`, with no runtime impact on the compiled plugin bundle).

## Findings

### 🔴 Critical
- None.

### 🟡 Warning
- **Root `npm audit` moderate advisories (`glob <=14.0.5` via `jest` devDependencies)**: `npm audit` at the repository root reported 19 moderate-severity vulnerabilities in `glob` (transitively required by `jest` / `ts-jest` / `babel-jest`), with 0 high or critical advisories. The compiled `anp-33-get-advice` plugin bundle has zero runtime npm dependencies.

### 🟢 Passed
- **No hardcoded secrets**: Scanned `get-advice.js`, `lib/**/*.js`, and `build/get-advice.compiled.js` for `AIza`-style keys, `Bearer` tokens, and long alphanumeric literals (`20+` chars) — none found.
- **API key is settings-driven**: Read via `app.settings[SETTING_API_KEY]` (`"Gemini API Key"`) in `lib/api/amplenote.js`.
- **API key sent as header, not query param**: `lib/api/gemini.js` sends `x-goog-api-key` in request headers and never appends it to URLs or logs it.
- **No `eval()` / `new Function()`**: None present in source or compiled bundle.
- **No DOM/HTML injection sinks**: No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `document.write` usage; the plugin produces markdown and plain text only.
- **No dynamic code loading**: Removed legacy dynamic `import("https://esm.run/@google/generative-ai")` from the old code; the module graph is fully static and bundled by `esbuild`.
- **HTTPS redirect verification**: `assertSecureResponseUrl()` verifies that followed `fetch` redirects remain on `https:` in both `lib/api/gemini.js` and `lib/api/adviceSlip.js`.
- **Untrusted text & markdown-injection defense**: `sanitizeInline()` strips control/bidi/invisible characters, collapses newlines, and enforces length caps on Advice Slip responses, Gemini structured fields, user topic/custom inputs, and upstream error messages.
- **URL parameter encoding**: `model` in `lib/api/gemini.js` and `query` in `lib/api/adviceSlip.js` are encoded with `encodeURIComponent()`.
- **Gemini safety settings**: All four harm categories (`HARASSMENT`, `HATE_SPEECH`, `SEXUALLY_EXPLICIT`, `DANGEROUS_CONTENT`) are pinned to `BLOCK_LOW_AND_ABOVE`.
