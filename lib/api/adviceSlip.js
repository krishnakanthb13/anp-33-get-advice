/**
 * @file adviceSlip.js
 * @description HTTP client for the free Advice Slip API (https://api.adviceslip.com).
 * Supports random advice or searching by topic.
 */

import {
  ADVICE_SLIP_BASE_URL,
  ADVICE_TEXT_MAX_LENGTH,
  ADVICE_TIMEOUT_MS,
  FALLBACK_ADVICE,
  TOPIC_MAX_LENGTH
} from "../constants.js";
import { assertSecureResponseUrl, decodeHtmlEntities, sanitizeInline } from "../utils/security.js";

/**
 * Fetches advice from Advice Slip, either random or matching a topic query.
 *
 * @param {string} [topic=""] - Optional search topic. Empty string fetches random advice.
 * @param {() => number} [random=Math.random] - Random source, injectable for tests.
 * @returns {Promise<{ advice: string, notFound?: boolean }>} - Sanitized advice or a notFound flag.
 */
export async function fetchAdviceSlip(topic = "", random = Math.random) {
  const query = sanitizeInline(topic, TOPIC_MAX_LENGTH);
  const url = query
    ? `${ADVICE_SLIP_BASE_URL}/search/${encodeURIComponent(query)}`
    : ADVICE_SLIP_BASE_URL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ADVICE_TIMEOUT_MS);

  try {
    let response;
    try {
      response = await fetch(url, { cache: "no-store", signal: controller.signal });
    } catch (err) {
      if (err?.name === "AbortError") {
        throw new Error(`Advice Slip did not respond within ${Math.round(ADVICE_TIMEOUT_MS / 1000)}s. Please try again.`);
      }
      const detail = sanitizeInline(err?.message, 200);
      const looksBlocked = err instanceof TypeError || /failed to fetch|load failed|networkerror|network error/i.test(detail);
      throw new Error(
        looksBlocked
          ? "Could not reach Advice Slip. Check your connection; if this persists, this client may be blocking the request (CORS)."
          : detail
            ? `Could not reach Advice Slip: ${detail}`
            : "Could not reach Advice Slip."
      );
    }

    assertSecureResponseUrl(response);

    if (!response.ok) {
      throw new Error(`Advice Slip API error: ${response.status}`);
    }

    let data;
    try {
      data = await response.json();
    } catch (err) {
      if (err?.name === "AbortError") {
        throw new Error(`Advice Slip did not respond within ${Math.round(ADVICE_TIMEOUT_MS / 1000)}s. Please try again.`);
      }
      throw new Error("Advice Slip returned an invalid response. Please try again.");
    }

    if (query) {
      if (data?.message || !Array.isArray(data?.slips) || data.slips.length === 0) {
        return { advice: "", notFound: true };
      }
      const index = Math.floor(random() * data.slips.length);
      const clamped = Math.min(Math.max(index, 0), data.slips.length - 1);
      const picked = sanitizeInline(decodeHtmlEntities(data.slips[clamped]?.advice), ADVICE_TEXT_MAX_LENGTH);
      return { advice: picked || FALLBACK_ADVICE };
    }

    const advice = sanitizeInline(decodeHtmlEntities(data?.slip?.advice), ADVICE_TEXT_MAX_LENGTH);
    return { advice: advice || FALLBACK_ADVICE };
  } finally {
    clearTimeout(timer);
  }
}
