/**
 * @file inlineAiAdvice.js
 * @description AI advice inserted at the cursor. Picks a concrete random topic
 * and requests a concise piece of advice from Gemini using structured JSON.
 */

import { PLUGIN_NAME, alert, generateStructuredAdvice, insertMarkdownOrFallback, requireApiKey } from "../api/index.js";
import { ERROR_MESSAGE_MAX_LENGTH, INLINE_ADVICE_SCHEMA, buildInlineAdvicePrompt, pickRandomTopic } from "../constants.js";
import { formatAdviceMarkdown, sanitizeInline } from "../utils/index.js";

/**
 * Generates a single piece of advice with Gemini and inserts it at the cursor.
 *
 * @param {object} app - Amplenote API object.
 * @returns {Promise<string|null>} - null when inserted, otherwise the markdown fallback.
 */
export async function runInlineAiAdvice(app) {
  const apiKey = await requireApiKey(app);
  if (!apiKey) return null;

  try {
    const { advice } = await generateStructuredAdvice({
      apiKey,
      prompt: buildInlineAdvicePrompt({ topic: pickRandomTopic() }),
      responseSchema: INLINE_ADVICE_SCHEMA
    });

    return await insertMarkdownOrFallback(app, formatAdviceMarkdown(advice));
  } catch (err) {
    const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
    await alert(app, detail ? `Advice generation failed.\n\n${detail}` : "Advice generation failed.", {
      preface: PLUGIN_NAME
    });
    return null;
  }
}
