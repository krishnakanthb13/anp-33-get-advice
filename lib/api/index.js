/**
 * @file index.js
 * @description Barrel for the API layer: Amplenote app wrappers, Gemini client,
 * and the Advice Slip provider.
 */

export {
  getApiKey,
  requireApiKey,
  alert,
  setStatus,
  prompt,
  createNote,
  insertNoteContent,
  deleteNote,
  insertMarkdownOrFallback,
  openNote
} from "./amplenote.js";

export { PLUGIN_NAME } from "../constants.js";

export {
  generateContent,
  generateContentWithRetry,
  generateStructuredAdvice,
  generateStructuredFields
} from "./gemini.js";

export { fetchAdviceSlip } from "./adviceSlip.js";
