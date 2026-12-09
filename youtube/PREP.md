# YouTube Video Preparation (PREP.md)

This document contains packaging metadata, a Gemini 3.8 Flash TTS Director Prompt, a user-focused walkthrough script, and an optional maintainer walkthrough for the **Get Advice Plugin** (`v0.0.13`) in Amplenote.

---

## 1. Packaging Metadata

### Title Options
* **Option A (Clear & Direct):** How to Use the Get Advice Plugin in Amplenote
* **Option B (Benefit-driven):** Instant Advice & Actionable AI Guidance in Amplenote with Get Advice
* **Install URL:** https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP
* **Video URL:** https://youtu.be/GxN3LphzPfQ

### Thumbnail Plan
- **Background:** Use Amplenote's dark mode color (`#1E1E1E`) as the solid background color.
- **Text Formatting:**
  - **"AMPLENOTE PLUGIN:"** must be uppercase, using vibrant Amplenote blue (`#007AFF`), aligned to the center.
  - **GET ADVICE** should be placed immediately below it in stark white, extra-large, bold typography.
- **Visual/Icon:** Place the official Amplenote logo/icon in the bottom right corner of the thumbnail.

### Description

💡 COMPLETE GUIDE TO THE GET ADVICE PLUGIN FOR AMPLENOTE

A straightforward, fact-based walkthrough of the Get Advice plugin for Amplenote. In this video, we cover all three commands included in the plugin — from free random or topic-searched advice via AdviceSlip and prompt-free inline AI advice to full structured AI Advice Notes powered by Google Gemini.

Whether you want a quick piece of practical advice right at your cursor or a structured action-plan note with context, concrete steps, and pitfalls to avoid, this plugin fits directly into your Amplenote workflow.

🔗 ESSENTIAL LINKS & RESOURCES
* Official 1-Click Install: https://www.amplenote.com/plugins/cRQZw9DNsLaB2FK5axBZaGUP
* Watch Video: https://youtu.be/GxN3LphzPfQ
* GitHub Repo: https://github.com/krishnakanthb13/anp-33-get-advice
* Try Amplenote (Sign Up): https://www.amplenote.com/signup?ref=7JGSMI4H0
* Explore My Amplenote Plugins: https://krishnakanthb13.github.io/A/
* Alternative Plugins Page: https://public.amplenote.com/Y3dy91/krishna-plugins
* Browse Official Amplenote Plugins: https://www.amplenote.com/plugins
* Support My Work & Development: https://krishnakanthb13.github.io/S/

🕒 VIDEO TIMESTAMPS
0:00 - Introduction & Overview
0:25 - Settings & Configuration (Gemini API Key)
0:51 - AdviceSlip (Free Random or Topic Search)
1:33 - AI Advice (One-Click Inline Gemini Advice)
2:01 - AI Advice Note (Structured Note Generator)
3:36 - Conclusion & Resources

💡 FEATURE BREAKDOWN
ADVICESLIP (INSERT TEXT)
* Optional Topic Prompt: Leave blank for random advice, or enter a keyword to search AdviceSlip.
* Zero Setup: Works out of the box with no API key required.

AI ADVICE (INSERT TEXT)
* Instant Inline Advice: Picks a concrete topic automatically and inserts one concise piece of advice at your cursor with no dialog.

AI ADVICE NOTE (APP OPTION)
* Model Selection: Choose from Gemini 3.1 Flash Lite, Gemini 3.5 Flash Lite, Gemini 4 Hydrogen, Gemini 3.8 Flash, or Gemini 3 Flash.
* Topic Dropdown & Custom Input: Pick from 23 built-in topics or type a custom requirement that overrides the dropdown.
* Keep It Simple Toggle: Switch between detailed action plans and concise summaries, saved under the -reports/-ai-advice tag.

#Amplenote #AmplenotePlugins #PKM #Productivity #GeminiAI #NoteTaking #OpenSource

---

## 2. Gemini 3.8 Flash TTS Director Prompt

```text
Audio Profile: Professional, friendly software developer and educator; clear, neutral American accent; calm, articulate, and engaging cadence.
Scene: Quiet recording studio, close-mic screencast narration with clean room tone and zero echo.
Director's Notes: Keep delivery conversational and factual; deliberate pause after feature titles; enunciate technical terms and UI labels clearly without rushing. Never read punctuation or stage cues aloud.

Transcript:

[warmly] Welcome! In this walkthrough, we are looking at the Get Advice plugin for Amplenote, available through the Amplenote Plugin Marketplace. Get Advice gives you three ways to bring practical guidance into your notes: a free AdviceSlip lookup, an instant inline A-I Advice command, and a full structured A-I Advice Note generator powered by Google Gemini.

<long pause>

[clear enunciate] Let's start with configuration. Open your plugin settings in Amplenote. You will see a single setting called Gemini A-P-I Key. If you only plan to use AdviceSlip, you do not need an A-P-I key at all -- it works right out of the box. If you want to use A-I Advice or A-I Advice Note, paste your Google A-I Studio key into the Gemini A-P-I Key field, and you are ready to go.

<long pause>

[confident] Moving on to our first command: AdviceSlip. Inside any note, type an open curly brace to open the insert menu, and select AdviceSlip. A simple prompt appears asking you to enter a topic, or leave it blank for random advice. If you leave it blank and submit, the plugin fetches a random tip and inserts it as a clean blockquote right at your cursor. If you type a topic like focus or career, it searches for matching advice and inserts one for you. If no match is found, a quick alert lets you know. In short: AdviceSlip is your zero-setup option for quick random or keyword-based advice.

<long pause>

[warmly] Next, let's look at A-I Advice. From the same insert menu, choose A-I Advice. Unlike AdviceSlip, this command asks no questions and shows no dialog. It automatically picks a concrete topic from its built-in list, asks Gemini for one concise piece of advice, and inserts it directly at your cursor as a blockquote. To recap: A-I Advice is one click for instant, distraction-free A-I guidance inside any note.

<long pause>

[confident] Finally, let's explore the flagship feature: A-I Advice Note. Open the command palette or app options menu and select A-I Advice Note. This opens a dialog with four controls. First is Gemini Model variants, where you can choose Gemini three-point-one Flash Lite, which is recommended for its generous free-tier limits, or switch to Gemini three-point-five Flash Lite, Gemini four Hydrogen, Gemini three-point-eight Flash, or Gemini three Flash. Second is the Advice Topic dropdown, featuring twenty-three built-in topics like Self-Love, Confidence, Productivity, and Resilience, plus Random Topic and Custom. Third is Custom Requirement, an optional text box that overrides the dropdown whenever you type your own specific situation or question. Fourth is the Keep It Simple checkbox, which switches the note from an extensive breakdown to a short, concise summary.

[clear enunciate] Once you submit, you will see a subtle status update in the editor while the note is generated. The plugin then creates a new note tagged reports slash a-i-advice, opens it automatically, and presents your core advice followed by three structured sections: Why It Matters, Action Steps, and Pitfalls to Avoid, along with a footer recording the topic, brevity setting, and model used. To sum up: A-I Advice Note turns any topic or custom prompt into an actionable, consistently formatted note.

<long pause>

[warmly] That covers everything in the Get Advice plugin for Amplenote. You can find the GitHub repository, documentation, and Amplenote plugin links in the description below. Thanks for watching, and see you in the next video!
```

---

## 3. Walkthrough Script (User-Focused)

### 0:00 - Introduction & Overview
Welcome! In this walkthrough, we are looking at the **Get Advice** plugin for Amplenote, available through the Amplenote Plugin Marketplace. Get Advice gives you three ways to bring practical guidance into your notes:
- **AdviceSlip** (`insertText`): Free random or keyword-searched advice with no API key required.
- **AI Advice** (`insertText`): Instant, prompt-free Gemini advice inserted right at your cursor.
- **AI Advice Note** (`appOption`): A structured AI reflection and action-plan note generator.

### 0:30 - Settings & Configuration
In your plugin settings, there is one configuration field: **`Gemini API Key`**.
- **AdviceSlip** requires no key and works immediately.
- **AI Advice** and **AI Advice Note** require a Google AI Studio key pasted into `Gemini API Key`.

### 1:05 - AdviceSlip (Free Random or Topic Search)
1. Open the `{` insert menu inside any note and select **AdviceSlip**.
2. A prompt asks: *"Enter topic (Leave blank for Random)"*.
3. Leave it blank for a random tip, or enter a keyword (such as `career` or `focus`) to search.
4. The plugin inserts a blockquote at your cursor: `> 💡 **Advice:** ...`. If no advice matches your keyword, an alert lets you know.
- **TL;DR:** Zero-setup random or topic-searched advice inserted directly at your cursor.

### 1:55 - AI Advice (One-Click Inline Gemini Advice)
1. Open the `{` insert menu and select **AI Advice**.
2. No dialog or prompt appears — the plugin picks a concrete topic behind the scenes, generates one concise piece of advice with Gemini, and inserts it at your cursor as a blockquote.
- **TL;DR:** One click for instant, distraction-free AI advice inside any note.

### 2:35 - AI Advice Note (Structured Note Generator)
1. Open **App Options** and select **AI Advice Note**.
2. Configure the four options:
   - **Gemini Model variants:** Choose from Gemini 3.1 Flash Lite (Recommended), Gemini 3.5 Flash Lite, Gemini 4 Hydrogen, Gemini 3.8 Flash, or Gemini 3 Flash.
   - **Advice Topic:** Pick from 23 built-in topics, `Random Topic`, or `Custom…`.
   - **Custom Requirement:** Optional free-text field that overrides the dropdown when filled in.
   - **Keep It Simple:** Checkbox to switch between an extensive breakdown (default) and a short summary.
3. Submit to see a non-blocking status update while Gemini generates structured fields. The plugin creates and opens a note tagged `-reports/-ai-advice` containing:
   - The core **Advice** blockquote
   - **Why It Matters**
   - **Action Steps**
   - **Pitfalls to Avoid**
   - A metadata footer (`Topic`, `Keep It Simple`, `Model`)
- **TL;DR:** Turns any built-in or custom topic into a consistently structured, actionable note.

### 3:55 - Conclusion & Resources
That wraps up the **Get Advice** plugin for Amplenote. Check the description below for the GitHub repository, documentation, and Amplenote plugin directory links.

---

## 4. Maintainer Code Walkthrough (Optional)

For contributors maintaining `anp-33-get-advice`:
- **Entry Point & Modules:** [`get-advice.js`](../get-advice.js) wires `insertText` (`AdviceSlip`, `AI Advice`) and `appOption` (`AI Advice Note`) to modular handlers under `lib/features/`, `lib/api/`, `lib/utils/`, and `lib/constants.js`.
- **Bundling:** `node esbuild.js 33` compiles the ESM source into a self-contained IIFE at [`build/get-advice.compiled.js`](../build/get-advice.compiled.js) with zero external runtime dependencies.
- **Reliability & Security:** Gemini requests use `responseSchema` with kind-aware retries, Flash Lite fallback, a 90-second total budget, `escapeMarkdownInline()` on all note outputs, `deleteNote()` orphan cleanup on write failures, and 78 passing Jest tests across 5 suites.
