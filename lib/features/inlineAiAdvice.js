/**
 * @file inlineAiAdvice.js
 * @description AI advice inserted at the cursor. Picks a concrete random topic
 * and requests a concise piece of advice from Gemini using structured JSON.
 */

import { generateStructuredAdvice, insertMarkdownOrFallback, requireApiKey } from "../api/index.js";
import { INLINE_ADVICE_SCHEMA, buildInlineAdvicePrompt, pickRandomTopic } from "../constants.js";
import { formatAdviceMarkdown } from "../utils/index.js";
import { alertError } from "./errors.js";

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
    await alertError(app, "Advice generation failed.", err);
    return null;
  }
}
