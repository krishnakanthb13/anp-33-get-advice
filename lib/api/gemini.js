/**
 * @file gemini.js
 * @description Google Gemini REST client (generativelanguage.googleapis.com).
 * Builds the request, applies a timeout, and normalizes candidate/error shapes.
 * Supports structured (JSON schema) output and retries overloaded models against a
 * Flash Lite fallback chain before surfacing an error.
 */

import {
  ADVICE_PROSE_MAX_LENGTH,
  ADVICE_TEXT_MAX_LENGTH,
  ERROR_MESSAGE_MAX_LENGTH,
  GEMINI_BASE_URL,
  GEMINI_FLASH_LITE_CHAIN,
  GEMINI_INLINE_MAX_OUTPUT_TOKENS,
  GEMINI_MAX_OUTPUT_TOKENS,
  GEMINI_MAX_RETRY_DELAY_MS,
  GEMINI_RETRY_ATTEMPTS,
  GEMINI_RETRY_DELAY_MS,
  GEMINI_SAFETY_SETTINGS,
  GEMINI_TEMPERATURE,
  GEMINI_TIMEOUT_MS,
  GEMINI_TOTAL_BUDGET_MS
} from "../constants.js";
import { assertHttpsUrl, assertSecureResponseUrl, sanitizeInline } from "../utils/security.js";

// Failures worth retrying on the same model: throttling, transient server errors,
// network failures, and malformed structured output. Timeouts (504) are excluded so
// they advance to the next model instead of re-waiting the full timeout window.
const RETRY_SAME_STATUSES = new Set([0, 429, 500, 502, 503]);

// Error kinds another model could plausibly survive. Auth and safety blocks are
// terminal — trying a different model would not help and only burns quota.
const NEXT_MODEL_KINDS = new Set([
  "network",
  "rate-limit",
  "transient",
  "timeout",
  "model-not-found",
  "bad-request",
  "empty",
  "parse"
]);

function kindForStatus(status) {
  if (status === 401 || status === 403) return "auth";
  if (status === 404) return "model-not-found";
  if (status === 400) return "bad-request";
  if (status === 429) return "rate-limit";
  if (status === 504) return "timeout";
  if (status === 0) return "network";
  if (status >= 500) return "transient";
  return "unknown";
}

/**
 * Error carrying the HTTP status and a coarse kind so callers can decide whether to
 * retry the same model, advance to the next one, or stop.
 */
export class GeminiError extends Error {
  /**
   * @param {string} message - User-facing message.
   * @param {number} status - HTTP status code (0 for network/timeout failures).
   * @param {string} [kind] - Failure kind; derived from `status` when omitted.
   */
  constructor(message, status, kind = kindForStatus(status)) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
    this.kind = kind;
  }
}

/**
 * Whether a failed attempt should be retried on the same model.
 *
 * @param {unknown} err - The thrown error.
 * @returns {boolean} - True for overload, throttling, network, or parse failures.
 */
export function isRetryable(err) {
  return err instanceof GeminiError && RETRY_SAME_STATUSES.has(err.status);
}

/**
 * Whether another model may still succeed after this failure.
 *
 * @param {unknown} err - The thrown error.
 * @returns {boolean} - False for auth and safety failures (terminal).
 */
export function shouldTryNextModel(err) {
  return err instanceof GeminiError && NEXT_MODEL_KINDS.has(err.kind);
}

/**
 * Extracts the first non-empty text part from a `generateContent` response.
 *
 * @param {object} data - Parsed API response.
 * @returns {string} - The text content, or an empty string when absent.
 */
export function extractText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((part) => typeof part?.text === "string" && part?.thought !== true)
    .map((part) => part.text)
    .join("")
    .trim();
}

/**
 * Turns a failed Gemini response into a readable error message.
 *
 * @param {number} status - HTTP status code.
 * @param {object|null} data - Parsed response body, when available.
 * @returns {string} - A user-facing error message.
 */
export function describeError(status, data) {
  const apiMessage = sanitizeInline(data?.error?.message, ERROR_MESSAGE_MAX_LENGTH);
  const blocked = sanitizeInline(data?.promptFeedback?.blockReason, ERROR_MESSAGE_MAX_LENGTH);

  if (status === 401) {
    return 'Gemini rejected the API key. Check the "Gemini API Key" setting in the plugin note.';
  }
  if (status === 403) {
    return 'Gemini rejected the request (403). Check the "Gemini API Key" setting and that the key\'s project has access to this model.';
  }
  if (status === 429) {
    return "Gemini rate limit reached. Wait a moment or switch to a model with a higher free-tier limit.";
  }
  if (blocked) {
    return `Gemini blocked this request (${blocked}). Try a different topic.`;
  }
  if (apiMessage) {
    return `Gemini error ${status}: ${apiMessage}`;
  }
  return `Gemini request failed with status ${status}.`;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function timeoutError(timeoutMs) {
  return new GeminiError(
    `Gemini did not respond within ${Math.round(timeoutMs / 1000)}s. Try again or pick a faster model.`,
    504
  );
}

export function parseRetryAfter(value) {
  if (typeof value !== "string" || !value.trim()) return undefined;

  const trimmed = value.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds)) {
    if (seconds <= 0) return 0;
    return Math.min(seconds * 1000, GEMINI_MAX_RETRY_DELAY_MS);
  }

  const dateMs = Date.parse(trimmed);
  if (Number.isNaN(dateMs)) return undefined;
  return Math.min(Math.max(0, dateMs - Date.now()), GEMINI_MAX_RETRY_DELAY_MS);
}

function withTimeout(promise, timeoutMs, onTimeout) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(onTimeout()), timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function describeEmptyResponse(data) {
  const reason = sanitizeInline(data?.candidates?.[0]?.finishReason, ERROR_MESSAGE_MAX_LENGTH);

  if (reason === "MAX_TOKENS") {
    return "Gemini hit the output token limit before finishing. Try a model with a larger budget.";
  }
  if (reason === "SAFETY" || reason === "RECITATION") {
    return `Gemini blocked this response (${reason}). Try a different topic.`;
  }
  return "Gemini returned an empty response. Try a different topic or model.";
}

function emptyResponseKind(data) {
  const reason = sanitizeInline(data?.candidates?.[0]?.finishReason, ERROR_MESSAGE_MAX_LENGTH);
  return reason === "SAFETY" || reason === "RECITATION" ? "safety" : "empty";
}

/**
 * Posts a prompt to Gemini once, for a single model.
 *
 * @param {object} params - Request parameters.
 * @param {string} params.apiKey - Google Generative Language API key.
 * @param {string} params.model - Model id, e.g. `gemini-3.1-flash-lite`.
 * @param {string} params.prompt - The prompt text.
 * @param {object} [params.responseSchema] - Optional JSON schema enabling structured output.
 * @param {number} [params.maxOutputTokens] - Output token ceiling.
 * @param {number} [params.temperature] - Sampling temperature.
 * @param {number} [params.timeoutMs] - Abort timeout in milliseconds.
 * @returns {Promise<string>} - The generated text.
 * @throws {GeminiError} - On missing key, network failure, timeout, or API rejection.
 */
export async function generateContent({
  apiKey,
  model,
  prompt,
  responseSchema,
  maxOutputTokens = GEMINI_MAX_OUTPUT_TOKENS,
  temperature = GEMINI_TEMPERATURE,
  timeoutMs = GEMINI_TIMEOUT_MS
}) {
  if (!apiKey) {
    throw new GeminiError('No Gemini API key configured. Add a "Gemini API Key" setting to the plugin note.', 401);
  }

  const url = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`;
  assertHttpsUrl(url);
  const generationConfig = { temperature, maxOutputTokens };
  const safeTimeoutMs = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : GEMINI_TIMEOUT_MS;
  const startedAt = Date.now();

  if (responseSchema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = responseSchema;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          safetySettings: GEMINI_SAFETY_SETTINGS,
          generationConfig
        }),
        signal: controller.signal
      });
    } catch (err) {
      if (err?.name === "AbortError") throw timeoutError(timeoutMs);
      const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
      const looksBlocked = err instanceof TypeError || /failed to fetch|load failed|networkerror|network error/i.test(detail);
      throw new GeminiError(
        looksBlocked
          ? "Could not reach Gemini. Check your connection; if this persists, this client may be blocking the request (CORS)."
          : detail
            ? `Could not reach Gemini: ${detail}`
            : "Could not reach Gemini.",
        0
      );
    }

    assertSecureResponseUrl(response);

    let data = null;
    try {
      const remaining = Math.max(1, safeTimeoutMs - (Date.now() - startedAt));
      data = await withTimeout(response.json(), remaining, () => timeoutError(safeTimeoutMs));
    } catch (err) {
      if (err?.name === "AbortError") throw timeoutError(safeTimeoutMs);
      if (err instanceof GeminiError) throw err;
      data = null;
    }

    if (!response.ok) {
      const error = new GeminiError(describeError(response.status, data), response.status);
      if (response.status === 429) {
        const retryAfterMs = parseRetryAfter(response.headers?.get?.("retry-after"));
        if (retryAfterMs !== undefined) error.retryAfterMs = retryAfterMs;
      }
      throw error;
    }

    if (data?.promptFeedback?.blockReason) {
      throw new GeminiError(describeError(response.status, data), response.status, "safety");
    }

    const text = extractText(data);
    if (!text) {
      throw new GeminiError(describeEmptyResponse(data), response.status, emptyResponseKind(data));
    }

    return text;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates content, retrying transient failures on the same model and falling back
 * through the model chain for failures another model could survive: 404/400 errors,
 * timeouts, empty/truncated output, and malformed structured JSON. A total time budget
 * caps the whole operation.
 *
 * @param {object} params - Request parameters, plus chain/budget overrides.
 * @param {string[]} [params.models] - Ordered model ids to try.
 * @param {number} [params.attempts] - Attempts per model for transient failures.
 * @param {number} [params.retryDelayMs] - Base delay between attempts.
 * @param {number} [params.totalBudgetMs=90000] - Hard ceiling across all attempts/models.
 * @param {number} [params.timeoutMs] - Per-attempt abort timeout.
 * @param {(raw: string) => any} [params.parse] - Optional parser/validator run inside the
 *   attempt loop so malformed output is retried instead of aborting the chain.
 * @returns {Promise<string|any>} - The generated text, or parsed value when `parse` is set.
 * @throws {GeminiError} - The last error, annotated with the models attempted.
 */
export async function generateContentWithRetry({
  models = GEMINI_FLASH_LITE_CHAIN,
  attempts = GEMINI_RETRY_ATTEMPTS,
  retryDelayMs = GEMINI_RETRY_DELAY_MS,
  totalBudgetMs = GEMINI_TOTAL_BUDGET_MS,
  timeoutMs = GEMINI_TIMEOUT_MS,
  parse,
  onModelUsed,
  ...params
}) {
  if (!models.length) {
    throw new GeminiError("No Gemini models configured.", 0, "model-not-found");
  }

  const deadline = Date.now() + totalBudgetMs;
  let lastError = null;

  for (const model of models) {
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        lastError =
          lastError ?? new GeminiError("Gemini request timed out before completion.", 504, "timeout");
        break;
      }

      try {
        const raw = await generateContent({
          ...params,
          model,
          timeoutMs: Math.min(timeoutMs, remaining)
        });
        const output = parse ? parse(raw) : raw;
        onModelUsed?.(model);
        return output;
      } catch (err) {
        lastError = err;

        if (isRetryable(err) && attempt < attempts) {
          const retryAfterMs = Number.isFinite(err?.retryAfterMs) ? err.retryAfterMs : 0;
          const wait = Math.min(
            Math.max(retryDelayMs * attempt, retryAfterMs),
            GEMINI_MAX_RETRY_DELAY_MS,
            Math.max(0, deadline - Date.now())
          );
          await delay(wait);
          continue;
        }

        if (shouldTryNextModel(err)) break;
        throw err;
      }
    }
  }

  const tried = models.join(", ");
  throw new GeminiError(
    `${lastError?.message || "Gemini request failed."} (Tried: ${tried}.)`,
    lastError?.status ?? 503,
    lastError?.kind ?? "unknown"
  );
}

function parseJsonObject(raw) {
  const text = raw.trim().replace(/^```[a-zA-Z]*\s*/, "").replace(/\s*```$/, "");

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");

    if (start !== -1 && end > start) {
      try {
        parsed = JSON.parse(text.slice(start, end + 1));
      } catch {
        parsed = undefined;
      }
    }
  }

  if (parsed === undefined) {
    throw new GeminiError("Gemini returned a response that was not valid JSON. Try again.", 0, "parse");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new GeminiError("Gemini returned an unexpected response shape. Try again.", 0, "parse");
  }

  return parsed;
}

/**
 * Generates a single concise piece of advice as structured JSON, with retry and fallback.
 *
 * @param {object} params - Request parameters, forwarded to the retry wrapper.
 * @param {object} params.responseSchema - JSON schema describing `{ advice }`.
 * @param {number} [params.maxOutputTokens=GEMINI_INLINE_MAX_OUTPUT_TOKENS] - Output token ceiling.
 * @returns {Promise<{ advice: string }>} - The parsed advice.
 * @throws {Error} - When the model returns unparseable or incomplete JSON.
 */
export async function generateStructuredAdvice({
  responseSchema,
  maxOutputTokens = GEMINI_INLINE_MAX_OUTPUT_TOKENS,
  ...params
}) {
  return generateContentWithRetry({
    ...params,
    responseSchema,
    maxOutputTokens,
    parse: (raw) => {
      const parsed = parseJsonObject(raw);
      const advice = sanitizeInline(parsed.advice, ADVICE_TEXT_MAX_LENGTH);

      if (!advice) {
        throw new GeminiError("Gemini returned empty advice. Try a different topic.", 0, "empty");
      }

      return { advice };
    }
  });
}

const FIELD_MAX_LENGTHS = {
  advice: ADVICE_TEXT_MAX_LENGTH
};

function normalizeField(value, type, maxLength) {
  if (type === "string[]") {
    const items = Array.isArray(value) ? value : [value];
    return items
      .filter((item) => typeof item === "string")
      .map((item) => sanitizeInline(item, maxLength))
      .filter(Boolean);
  }

  return sanitizeInline(value, maxLength);
}

/**
 * Generates the extended advice note as structured JSON, with retry and fallback.
 *
 * @param {object} params - Request parameters, forwarded to the retry wrapper.
 * @param {object} params.responseSchema - JSON schema describing the note fields.
 * @param {Object<string, string>} params.fields - Field names mapped to their types.
 * @returns {Promise<object>} - The normalized fields.
 * @throws {Error} - When the model returns unparseable or incomplete JSON.
 */
export async function generateStructuredFields({ responseSchema, fields, ...params }) {
  return generateContentWithRetry({
    ...params,
    responseSchema,
    parse: (raw) => {
      const parsed = parseJsonObject(raw);
      const result = {};

      for (const [field, type] of Object.entries(fields)) {
        result[field] = normalizeField(parsed[field], type, FIELD_MAX_LENGTHS[field] ?? ADVICE_PROSE_MAX_LENGTH);
      }

      if (!result.advice) {
        throw new GeminiError("Gemini returned empty advice. Try a different topic.", 0, "empty");
      }

      return result;
    }
  });
}
