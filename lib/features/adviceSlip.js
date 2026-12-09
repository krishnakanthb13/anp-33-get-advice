/**
 * @file adviceSlip.js
 * @description Insert-text handler for the free Advice Slip API (random or topic search).
 */

import { PLUGIN_NAME, alert, fetchAdviceSlip, insertMarkdownOrFallback, prompt } from "../api/index.js";
import { ERROR_MESSAGE_MAX_LENGTH, TOPIC_MAX_LENGTH } from "../constants.js";
import { formatAdviceMarkdown, sanitizeInline } from "../utils/index.js";

/**
 * Prompts for an optional topic, fetches advice from Advice Slip, and inserts it
 * at the cursor (or returns the markdown fallback).
 *
 * @param {object} app - Amplenote API object.
 * @returns {Promise<string|null>} - null when inserted/cancelled, otherwise the markdown fallback.
 */
export async function runAdviceSlip(app) {
  let topicInput;
  try {
    topicInput = await prompt(app, "Enter topic (Leave blank for Random)");
  } catch (err) {
    const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
    await alert(app, detail ? `Could not read topic.\n\n${detail}` : "Could not read topic.", {
      preface: PLUGIN_NAME
    });
    return null;
  }

  if (topicInput === null) return null;

  const topic = sanitizeInline(topicInput, TOPIC_MAX_LENGTH);

  try {
    const { advice, notFound } = await fetchAdviceSlip(topic);
    if (notFound) {
      await alert(app, `No advice found for "${topic}".`, { preface: PLUGIN_NAME });
      return null;
    }

    return await insertMarkdownOrFallback(app, formatAdviceMarkdown(advice));
  } catch (err) {
    const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
    await alert(app, detail ? `Could not fetch advice.\n\n${detail}` : "Could not fetch advice.", {
      preface: PLUGIN_NAME
    });
    return null;
  }
}
