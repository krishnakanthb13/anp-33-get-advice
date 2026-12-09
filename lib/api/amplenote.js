/**
 * @file amplenote.js
 * @description Thin wrappers around the Amplenote `app.*` interface. This is the
 * only module besides the entry point that may touch `app`.
 */

import { PLUGIN_NAME, SETTING_API_KEY } from "../constants.js";

const MISSING_API_KEY_MESSAGE =
  'No Gemini API key found. Add a "Gemini API Key" setting to this plugin note (get one at https://aistudio.google.com/app/apikey), then try again.';

/**
 * Reads the Gemini API key from the plugin settings.
 *
 * @param {object} app - Amplenote API object.
 * @returns {string} - The trimmed key, or an empty string when unset or not a string.
 */
export function getApiKey(app) {
  const value = app?.settings?.[SETTING_API_KEY];
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Reads the API key, alerting the user once when it is missing.
 *
 * @param {object} app - Amplenote API object.
 * @returns {Promise<string|null>} - The key, or null after alerting when unset.
 */
export async function requireApiKey(app) {
  const apiKey = getApiKey(app);
  if (apiKey) return apiKey;

  await alert(app, MISSING_API_KEY_MESSAGE, { preface: PLUGIN_NAME });
  return null;
}

/**
 * Shows a message to the user.
 *
 * @param {object} app - Amplenote API object.
 * @param {string} message - Message body.
 * @param {object} [options] - Extra `app.alert` options (e.g. `preface`, `actions`).
 * @returns {Promise<any>} - The selected action value, or null when dismissed.
 */
export async function alert(app, message, options = {}) {
  return app.alert(message, options);
}

/**
 * Sets the host's non-modal running status, when the client supports it. Best effort:
 * never throws, so progress reporting can't break an action.
 *
 * @param {object} app - Amplenote API object.
 * @param {string} message - Status text.
 * @returns {void}
 */
export function setStatus(app, message) {
  const setStatusFn = app?.context?.setStatus;
  if (typeof setStatusFn !== "function") return;

  try {
    setStatusFn.call(app.context, message);
  } catch {
    // Status is purely cosmetic; ignore failures.
  }
}

/**
 * Prompts the user with input fields.
 *
 * @param {object} app - Amplenote API object.
 * @param {string} message - Prompt message.
 * @param {object} [options] - `app.prompt` options including `inputs`.
 * @returns {Promise<any>} - The collected values, or null when cancelled.
 */
export async function prompt(app, message, options) {
  return app.prompt(message, options);
}

/**
 * Creates a note with the given name and tags.
 *
 * @param {object} app - Amplenote API object.
 * @param {string} name - Note title.
 * @param {string[]} tags - Tags to apply.
 * @returns {Promise<string>} - UUID of the new note.
 */
export async function createNote(app, name, tags) {
  return app.createNote(name, tags);
}

/**
 * Appends markdown content to an existing note.
 *
 * @param {object} app - Amplenote API object.
 * @param {string} uuid - Target note UUID.
 * @param {string} content - Markdown to insert.
 * @returns {Promise<void>}
 */
export async function insertNoteContent(app, uuid, content) {
  if (typeof uuid !== "string" || !uuid.trim()) {
    throw new Error("Cannot insert content: missing target note UUID.");
  }
  return app.insertNoteContent({ uuid }, content, { atEnd: true });
}

/**
 * Deletes a note (users can restore it for 30 days).
 *
 * @param {object} app - Amplenote API object.
 * @param {string} uuid - Target note UUID.
 * @returns {Promise<boolean>} - Whether the note existed and was deleted.
 */
export async function deleteNote(app, uuid) {
  if (typeof uuid !== "string" || !uuid.trim()) {
    throw new Error("Cannot delete note: missing target note UUID.");
  }
  return app.deleteNote({ uuid });
}

/**
 * Inserts markdown at the cursor, preferring the editor's `replaceSelection` so the
 * host does not backslash-escape markdown syntax. Returns `null` once the content has
 * been inserted directly, or the markdown for the host to insert as a fallback.
 *
 * @param {object} app - Amplenote API object.
 * @param {string} markdown - Markdown to insert.
 * @returns {Promise<string|null>} - null when inserted, otherwise the markdown to insert.
 */
export async function insertMarkdownOrFallback(app, markdown) {
  const replaceSelection = app?.context?.replaceSelection;

  if (typeof replaceSelection === "function") {
    try {
      const replaced = await replaceSelection.call(app.context, markdown);
      if (replaced !== false) return null;
    } catch (err) {
      console.error("replaceSelection failed, falling back to host insertion:", err);
    }
  }

  return markdown;
}

/**
 * Navigates the client to the given note.
 *
 * @param {object} app - Amplenote API object.
 * @param {string} uuid - Target note UUID.
 * @returns {Promise<void>}
 */
export async function openNote(app, uuid) {
  if (typeof uuid !== "string" || !uuid.trim()) {
    throw new Error("Cannot open note: missing target note UUID.");
  }

  const opened = await app.navigate(`https://www.amplenote.com/notes/${encodeURIComponent(uuid)}`);
  if (opened === false) {
    throw new Error("The note was saved but could not be opened automatically. Open it from the notes list.");
  }
}
