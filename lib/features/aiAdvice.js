/**
 * @file aiAdvice.js
 * @description AI advice note writer: prompts for a model, topic (dropdown or custom),
 * and brevity option, generates structured advice with Gemini, and writes a new note.
 */

import {
  PLUGIN_NAME,
  alert,
  createNote,
  generateStructuredFields,
  insertNoteContent,
  openNote,
  prompt,
  requireApiKey
} from "../api/index.js";
import {
  AI_DISCLAIMER,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_TOPIC,
  ERROR_MESSAGE_MAX_LENGTH,
  EXTENDED_ADVICE_FIELDS,
  EXTENDED_ADVICE_SCHEMA,
  GEMINI_FLASH_LITE_CHAIN,
  TAG_ADVICE_REPORTS,
  buildModelOptions,
  buildStructuredAdvicePrompt,
  buildTopicInputs,
  resolveTopic
} from "../constants.js";
import { buildAdviceNoteMarkdown, buildNoteTitle, renderAdviceNote, sanitizeInline } from "../utils/index.js";

async function alertFailure(app, summary, err) {
  const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
  await alert(app, detail ? `${summary}\n\n${detail}` : summary, { preface: PLUGIN_NAME });
}

/**
 * Collects the model, topic, and brevity choice from the user.
 *
 * @param {object} app - Amplenote API object.
 * @returns {Promise<{ model: string, topic: string, keepSimple: boolean } | null>} - The choices, or null when cancelled.
 */
async function collectOptions(app) {
  const result = await prompt(app, AI_DISCLAIMER, {
    inputs: [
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
    ]
  });

  if (!result) return null;

  // `app.prompt` answers positionally, so this order must match the inputs above.
  const [model, topic, custom, keepSimple] = result;
  return {
    model: model || DEFAULT_GEMINI_MODEL,
    topic: resolveTopic(topic, custom),
    keepSimple: Boolean(keepSimple)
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
    await alertFailure(app, "Could not read your advice options.", err);
    return;
  }

  if (!options) {
    await alert(app, "Operation has been cancelled. Tata! Bye Bye! Cya!", { preface: PLUGIN_NAME });
    return;
  }

  await alert(app, "Operation has started. It may take a couple of seconds for it to complete!", {
    preface: PLUGIN_NAME
  });

  let fields;
  try {
    const models = [options.model, ...GEMINI_FLASH_LITE_CHAIN.filter((m) => m !== options.model)];

    fields = await generateStructuredFields({
      apiKey,
      models,
      fields: EXTENDED_ADVICE_FIELDS,
      responseSchema: EXTENDED_ADVICE_SCHEMA,
      prompt: buildStructuredAdvicePrompt({ topic: options.topic, keepSimple: options.keepSimple })
    });
  } catch (err) {
    await alertFailure(app, "Advice generation failed.", err);
    return;
  }

  const title = buildNoteTitle(options.topic, DEFAULT_TOPIC);
  const markdown = buildAdviceNoteMarkdown(
    renderAdviceNote({ ...fields, topic: options.topic }),
    {
      topic: options.topic,
      keepSimple: options.keepSimple,
      model: options.model
    }
  );

  let uuid;
  try {
    uuid = await createNote(app, title, [TAG_ADVICE_REPORTS]);
    await insertNoteContent(app, uuid, markdown);
  } catch (err) {
    const summary = uuid
      ? `Could not write the advice into the new note (${uuid}).`
      : "Could not create the advice note.";
    await alertFailure(app, summary, err);
    return;
  }

  try {
    await openNote(app, uuid);
  } catch (err) {
    await alertFailure(app, "Advice saved, but the note could not be opened.", err);
    return;
  }

  await alert(app, "Operation has been Completed. You can start your enlightenment with AI Advice on the mentioned topic.", {
    preface: PLUGIN_NAME
  });
}
