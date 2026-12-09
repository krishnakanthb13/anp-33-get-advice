/**
 * @file errors.js
 * @description Shared error-to-alert helper so every feature reports failures with the
 * same sanitized, length-capped style.
 */

import { PLUGIN_NAME, alert } from "../api/index.js";
import { ERROR_MESSAGE_MAX_LENGTH } from "../constants.js";
import { sanitizeInline } from "../utils/index.js";

/**
 * Shows a failure summary plus the sanitized error detail (when present).
 *
 * @param {object} app - Amplenote API object.
 * @param {string} summary - Short, user-facing description of what failed.
 * @param {unknown} err - The caught error.
 * @returns {Promise<void>}
 */
export async function alertError(app, summary, err) {
  const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
  await alert(app, detail ? `${summary}\n\n${detail}` : summary, { preface: PLUGIN_NAME });
}
