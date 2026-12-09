/**
 * @file get-advice.js
 * @description Amplenote Plugin: Get Advice (anp-33-get-advice)
 * Inserts free advice from Advice Slip or an AI-generated piece of advice at the
 * cursor, and writes an extended AI advice note powered by Gemini.
 */

import { runAdviceSlip, runAiAdvice, runInlineAiAdvice } from "./lib/features/index.js";

const plugin = {
  insertText: {
    "AdviceSlip": runAdviceSlip,
    "AI Advice": runInlineAiAdvice
  },

  appOption: {
    "AI Advice Note": runAiAdvice
  }
};

export default plugin;
