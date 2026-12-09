# anp-33-get-advice

Amplenote plugin with two insert-at-cursor advice actions (`AdviceSlip` and `AI Advice`) and one structured AI advice note generator (`AI Advice Note`).

> **AdviceSlip** needs no API key. **AI Advice** and **AI Advice Note** use a Gemini API key and return structured JSON rendered deterministically by the plugin, so the layout is consistent across every model.
>
> 🚀 **1-Click Install**: [Amplenote Plugin Directory](https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP) · 🎥 **Video Walkthrough**: [Watch on YouTube](https://youtu.be/GxN3LphzPfQ)
>
> Gemini calls retry transient failures and fall back through the Flash Lite chain on retired models, timeouts, empty/truncated output, and malformed JSON — bounded by a 90-second total budget.
>
> 📄 **Technical details**: [CODE_DOCUMENTATION.md](CODE_DOCUMENTATION.md) · **Design rationale**: [DESIGN_PHILOSOPHY.md](DESIGN_PHILOSOPHY.md) · **Security audit**: [SECURITY.md](SECURITY.md) · **Code audit**: [ds.md](ds.md)

## Features

| Command | Type | What it does |
| :--- | :--- | :--- |
| **AdviceSlip** | `insertText` | Prompts for an optional topic (leave blank for random), fetches from [api.adviceslip.com](https://api.adviceslip.com), and inserts a formatted blockquote at the cursor. |
| **AI Advice** | `insertText` | Picks a concrete random topic, generates one concise piece of advice with Gemini, and inserts it at the cursor without prompting. |
| **AI Advice Note** | `appOption` | Prompts for a Gemini model, advice topic (dropdown or custom text override), and brevity mode, then writes a structured note tagged `-reports/-ai-advice`. |

Both `insertText` actions insert a blockquote at the cursor:

```markdown
> 💡 **Advice:** Focus on one priority each morning.
```

## Configuration

| Setting | Required | Description |
| :--- | :--- | :--- |
| `Gemini API Key` | Only for **AI Advice** and **AI Advice Note** | Google AI Studio key ([get one](https://aistudio.google.com/app/apikey)). **AdviceSlip** needs no key. |

### Supported Gemini Models

- `gemini-3.1-flash-lite` — Gemini 3.1 Flash Lite (15 RPM / 500 RPD) — Recommended / Default
- `gemini-3.5-flash-lite` — Gemini 3.5 Flash Lite (15 RPM / 500 RPD)
- `gemini-4-hydrogen` — Gemini 4 Hydrogen (5 RPM / 20 RPD) — Newest
- `gemini-3.8-flash` — Gemini 3.8 Flash (5 RPM / 20 RPD)
- `gemini-3-flash-preview` — Gemini 3 Flash (5 RPM / 20 RPD)

> Free-tier limits and model availability change over time. Verify ids and quotas against
> [Google's Gemini API model docs](https://ai.google.dev/gemini-api/docs/models) when updating
> `GEMINI_MODELS` in `lib/constants.js`. If a selected model is retired, the plugin falls back
> to the Flash Lite chain automatically.

## Reliability & Safety

- **Retry vs. fallback:** `429`/`5xx`/network failures retry the same model; `404` (retired model),
  `400`, timeouts, empty/`MAX_TOKENS` output, and malformed JSON advance to the next model. Auth
  (`401`/`403`) and safety blocks stop immediately.
- **Total budget:** one logical request is capped at 90 seconds across all models/attempts.
- **Markdown safety:** untrusted advice (Advice Slip and Gemini) is Markdown/HTML-escaped before it
  reaches a note, so links, images, and raw tags cannot be injected.
- **Progress:** long generations report through the host's non-modal status line instead of a
  blocking dialog.
- **Network:** both providers are called directly from the plugin sandbox, so the host must allow
  CORS for `generativelanguage.googleapis.com` and `api.adviceslip.com`. If either is blocked, the
  plugin reports an actionable connection error.

## Install

### Option 1 — 1-Click Install (Recommended)

Install directly from the [Amplenote Plugin Directory](https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP), or watch the [YouTube walkthrough](https://youtu.be/GxN3LphzPfQ) for a guided tour.

### Option 2 — Manual Install

1. Create a note named **Get Advice Plugin**.
2. Add a metadata table at the top of the note:

   | Field | Value |
   | :--- | :--- |
   | `name` | Get Advice |
   | `description` | Random advice via AdviceSlip and structured AI advice powered by Gemini |
   | `icon` | lightbulb |
   | `setting` | Gemini API Key |

3. Add a JavaScript code block and paste [`build/get-advice.compiled.js`](build/get-advice.compiled.js) into it.
4. Go to **Account Settings** -> **Plugins**, and select the note you just created to activate it.

## Development

```bash
# Bundle plugin
node esbuild.js 33

# Run tests (78 tests across 5 suites)
$env:NODE_OPTIONS="--experimental-vm-modules"; npx jest "anp-33-get-advice/test" --verbose
```
