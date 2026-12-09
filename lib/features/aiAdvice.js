/**
 * @file aiAdvice.js
 * @description AI advice note writer: prompts for a model, topic (dropdown or custom),
 * and brevity option, generates structured advice with Gemini, and writes a new note.
 */

import {
  PLUGIN_NAME,
  alert,
  createNote,
  deleteNote,
  generateStructuredFields,
  insertNoteContent,
  openNote,
  prompt,
  requireApiKey,
  setStatus
} from "../api/index.js";
import {
  AI_DISCLAIMER,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_TOPIC,
  EXTENDED_ADVICE_FIELDS,
  EXTENDED_ADVICE_SCHEMA,
  GEMINI_FLASH_LITE_CHAIN,
  TAG_ADVICE_REPORTS,
  buildModelOptions,
  buildStructuredAdvicePrompt,
  buildTopicInputs,
  resolveTopic
} from "../constants.js";
import { buildAdviceNoteMarkdown, buildNoteTitle, renderAdviceNote } from "../utils/index.js";
import { normalizePromptResult, toBoolean } from "../utils/coerce.js";
import { alertError } from "./errors.js";

const OPTION_INPUT_COUNT = 4;

/**
 * Collects the model, topic, and brevity choice from the user.
 *
 * @param {object} app - Amplenote API object.
 * @returns {Promise<{ model: string, topic: string, keepSimple: boolean } | null>} - The choices, or null when cancelled.
 * @throws {Error} - When the host returns an unexpected prompt result shape.
 */
async function collectOptions(app) {
  const inputs = [
    {
      label: "Gemini Model variants",
      type: "select",
      options: buildModelOptions(),
      value: DEFAULT_GEMINI_MODEL
    },
    ...buildTopicInputs(),
    {
      label: "Keep It Simple (Default: Extensive!)",
      type: "checkbox"
    }
  ];
  const result = await prompt(app, AI_DISCLAIMER, { inputs });
  const values = normalizePromptResult(result, inputs);
  if (!values) return null;

  if (values.length < OPTION_INPUT_COUNT) {
    throw new Error("Unexpected response from the options prompt. Please try again.");
  }

  // Values are positional; `normalizePromptResult` also supports label-keyed object results.
  const [model, topic, custom, keepSimple] = values;
  return {
    model: typeof model === "string" && model ? model : DEFAULT_GEMINI_MODEL,
    topic: resolveTopic(topic, custom),
    keepSimple: toBoolean(keepSimple)
  };
}

/**
 * Generates advice with Gemini and writes it into a new note under `-reports/-ai-advice`.
 *
 * @param {object} app - Amplenote API object.
 * @returns {Promise<void>}
 */
export async function runAiAdvice(app) {
  const apiKey = await requireApiKey(app);
  if (!apiKey) return;

  let options;
  try {
    options = await collectOptions(app);
  } catch (err) {
    await alertError(app, "Could not read your advice options.", err);
    return;
  }

  if (!options) {
    await alert(app, "Operation has been cancelled. Tata! Bye Bye! Cya!", { preface: PLUGIN_NAME });
    return;
  }

  setStatus(app, "Generating your advice note…");

  let fields;
  let modelUsed = options.model;
  try {
    const models = [options.model, ...GEMINI_FLASH_LITE_CHAIN.filter((m) => m !== options.model)];

    fields = await generateStructuredFields({
      apiKey,
      models,
      fields: EXTENDED_ADVICE_FIELDS,
      responseSchema: EXTENDED_ADVICE_SCHEMA,
      prompt: buildStructuredAdvicePrompt({ topic: options.topic, keepSimple: options.keepSimple }),
      onModelUsed: (used) => {
        modelUsed = used;
      }
    });
  } catch (err) {
    setStatus(app, "");
    await alertError(app, "Advice generation failed.", err);
    return;
  }

  const modelLabel = modelUsed !== options.model ? `${modelUsed} (fallback from ${options.model})` : modelUsed;
  const title = buildNoteTitle(options.topic, DEFAULT_TOPIC);
  const markdown = buildAdviceNoteMarkdown(
    renderAdviceNote({ ...fields, topic: options.topic }),
    {
      topic: options.topic,
      keepSimple: options.keepSimple,
      model: modelLabel
    }
  );

  setStatus(app, "Saving your advice note…");

  let uuid;
  try {
    uuid = await createNote(app, title, [TAG_ADVICE_REPORTS]);
    await insertNoteContent(app, uuid, markdown);
  } catch (err) {
    setStatus(app, "");

    let summary = "Could not create the advice note.";
    if (uuid) {
      summary = `Could not write the advice into the new note (${uuid}).`;
      try {
        const deleted = await deleteNote(app, uuid);
        summary +=
          deleted === false ? " An empty note may have been left behind." : " The empty note was removed.";
      } catch {
        summary += " An empty note may have been left behind.";
      }
    }

    await alertError(app, summary, err);
    return;
  }

  setStatus(app, "");

  try {
    await openNote(app, uuid);
  } catch (err) {
    await alertError(app, "Advice saved, but the note could not be opened.", err);
    return;
  }

  await alert(app, "Operation has been Completed. You can start your enlightenment with AI Advice on the mentioned topic.", {
    preface: PLUGIN_NAME
  });
}
