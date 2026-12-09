/**
 * @file markdown.js
 * @description Pure markdown builders for inline advice and generated advice notes. No app.* calls.
 */

import { DEFAULT_TOPIC, FALLBACK_ADVICE, NO_PROSE_FALLBACK, NO_STEPS_FALLBACK } from "../constants.js";
import { trimText } from "./security.js";

/**
 * Builds the markdown inserted into the note for a single piece of advice.
 *
 * @param {string} advice - The advice text.
 * @returns {string} - Blockquote markdown.
 */
export function formatAdviceMarkdown(advice) {
  return `> 💡 **Advice:** ${trimText(advice) || FALLBACK_ADVICE}`;
}

/**
 * Wraps a sentence into a bullet point.
 *
 * @param {string} text - The bullet text.
 * @param {number} [depth=0] - Nesting level; each level adds two spaces.
 * @returns {string} - A markdown bullet line.
 */
function bullet(text, depth = 0) {
  return `${"  ".repeat(depth)}- ${text}`;
}

/**
 * Builds a bulleted section: a bold label followed by its bullet points.
 *
 * @param {string} label - Section label, used as the parent bullet.
 * @param {string[]} items - Child bullet points.
 * @returns {string} - The rendered section.
 */
function bulletSection(label, items) {
  const lines = [bullet(`**${label}**`)];
  for (const item of items) lines.push(bullet(item, 1));
  return lines.join("\n");
}

/**
 * Splits a prose answer into sub-bullets on sentence boundaries.
 *
 * @param {string} text - The prose to split.
 * @returns {string[]} - One entry per sentence.
 */
function toSentences(text) {
  return (trimText(text).match(/[^.!?]*[.!?]+|[^.!?]+$/g) || [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/**
 * Builds the note body from the structured advice fields.
 *
 * @param {object} fields - Structured fields returned by the model.
 * @param {string} fields.advice - Core advice statement.
 * @param {string} fields.context - Why this advice matters / what it addresses.
 * @param {string[]} fields.steps - Concrete action steps to apply it.
 * @param {string} fields.pitfalls - Common mistake or pitfall to avoid.
 * @param {string} fields.topic - Topic used for the heading.
 * @returns {string} - The rendered note body.
 */
export function renderAdviceNote({ advice, context, steps, pitfalls, topic }) {
  const heading = trimText(topic) || DEFAULT_TOPIC;
  const actionSteps = (Array.isArray(steps) ? steps : [steps])
    .map((step) => trimText(step))
    .filter(Boolean);
  const contexts = toSentences(context);
  const pitfallList = toSentences(pitfalls);

  const sections = [
    bulletSection("Why It Matters", contexts.length ? contexts : [NO_PROSE_FALLBACK]),
    bulletSection("Action Steps", actionSteps.length ? actionSteps : [NO_STEPS_FALLBACK]),
    bulletSection("Pitfalls to Avoid", pitfallList.length ? pitfallList : [NO_PROSE_FALLBACK])
  ];

  return [`### ${heading}`, "", `> 💡 **Advice:** ${trimText(advice)}`, "", sections.join("\n\n")].join("\n");
}

/**
 * Appends the provenance footer to a rendered note body.
 *
 * @param {string} body - The rendered markdown body.
 * @param {object} params - Footer metadata.
 * @param {string} [params.topic] - Topic requested by the user.
 * @param {boolean} [params.keepSimple] - Whether brevity mode was enabled.
 * @param {string} params.model - The Gemini model id used.
 * @returns {string} - The full note markdown.
 */
export function buildAdviceNoteMarkdown(body, { topic, keepSimple, model }) {
  const subject = trimText(topic) || DEFAULT_TOPIC;
  const footer = [
    "",
    `> Topic: ${subject}.`,
    `> Keep It Simple: ${keepSimple}.`,
    `> Model: ${model}.`
  ].join("\n");

  return `${trimText(body)}\n${footer}`;
}
