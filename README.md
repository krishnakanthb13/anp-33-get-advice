# anp-33-get-advice

Amplenote plugin with two insert-at-cursor advice actions (`AdviceSlip` and `AI Advice`) and one structured AI advice note generator (`AI Advice Note`).

> **AdviceSlip** needs no API key. **AI Advice** and **AI Advice Note** use a Gemini API key and return structured JSON rendered deterministically by the plugin, so the layout is consistent across every model.
>
> 📄 **Technical details**: [CODE_DOCUMENTATION.md](CODE_DOCUMENTATION.md) · **Design rationale**: [DESIGN_PHILOSOPHY.md](DESIGN_PHILOSOPHY.md) · **Security audit**: [SECURITY.md](SECURITY.md)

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

## Quick Start (Manual Install)

1. Create a note named **Get Advice Plugin**.
2. Add a metadata table at the top of the note:

   | Field | Value |
   | :--- | :--- |
   | `name` | Get Advice |
   | `description` | Random advice via AdviceSlip and structured AI advice powered by Gemini |
   | `icon` | lightbulb |
   | `setting` | Gemini API Key |

3. Add a JavaScript code block and paste [`build/get-advice.compiled.js`](build/get-advice.compiled.js) into it.

## Development

```bash
# Bundle plugin
node esbuild.js 33

# Run tests (54 tests across 5 suites)
$env:NODE_OPTIONS="--experimental-vm-modules"; npx jest "anp-33-get-advice/test" --verbose
```
