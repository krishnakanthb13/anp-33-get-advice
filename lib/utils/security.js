/**
 * @file security.js
 * @description Defensive helpers for untrusted input: single-line text sanitizing for
 * third-party payloads, and transport verification for followed redirects. No app.* calls.
 */

// Invisible formatting characters stripped outright (soft hyphen, Arabic letter mark,
// Mongolian vowel separator, zero-width space, BOM). Spacing these would corrupt words.
const INVISIBLE_CHARS = /[\u00AD\u061C\u180E\u200B\uFEFF]/g;

// C0/C1 control characters plus bidi overrides (Trojan Source) and line separators.
// Zero-width joiner/non-joiner (U+200C/U+200D) are deliberately kept for emoji/scripts.
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u2028-\u202F\u2066-\u2069]/g;

/**
 * Collapses untrusted text onto a single line and caps its length.
 *
 * @param {any} value - Candidate text from an untrusted source.
 * @param {number} [maxLength=500] - Maximum characters kept before truncating.
 * @returns {string} - Single-line text, or an empty string for non-strings.
 */
export function sanitizeInline(value, maxLength = 500) {
  if (typeof value !== "string") return "";
  if (maxLength <= 0) return "";

  const cleaned = value.replace(INVISIBLE_CHARS, "").replace(UNSAFE_CHARS, " ").replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;

  const truncated = Array.from(cleaned).slice(0, Math.max(0, maxLength - 1)).join("");
  return `${truncated.trimEnd()}…`;
}

// Markdown/HTML metacharacters that could turn plain advice into links, images,
// emphasis, tables, or raw HTML when Amplenote renders the note (GFM).
const MARKDOWN_SPECIAL_CHARS = /([\\`*_[\]()#!|~])/g;

/**
 * Neutralizes Markdown and HTML syntax in untrusted text before it is embedded in
 * note markdown. Collapses newlines first so a value can never start a new block.
 *
 * @param {any} value - Untrusted text (Advice Slip payload, Gemini field, topic).
 * @returns {string} - Single-line text with Markdown/HTML constructs escaped.
 */
export function escapeMarkdownInline(value) {
  if (typeof value !== "string") return "";

  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized) return "";

  return normalized
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\\/g, "\\\\")
    .replace(MARKDOWN_SPECIAL_CHARS, "\\$1");
}

// Small named-entity set used by the Advice Slip API. Numeric entities are handled too.
const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " "
};

function fromCodePointSafe(code) {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return "";
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}

/**
 * Decodes the common HTML entities returned by the Advice Slip API so users see
 * `Don't "panic"` rather than `Don&#39;t &quot;panic&quot;`.
 *
 * @param {any} value - Raw provider text.
 * @returns {string} - Text with named and numeric entities decoded (empty for non-strings).
 */
export function decodeHtmlEntities(value) {
  if (typeof value !== "string") return "";

  return value.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g, (match, entity) => {
    const lower = entity.toLowerCase();

    if (lower.startsWith("#x")) return fromCodePointSafe(parseInt(lower.slice(2), 16));
    if (lower.startsWith("#")) return fromCodePointSafe(parseInt(lower.slice(1), 10));
    if (Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)) return NAMED_ENTITIES[lower];

    return match;
  });
}

/**
 * Safely trims a value that is expected to be a string.
 *
 * @param {any} value - Candidate string.
 * @returns {string} - The trimmed string, or an empty string for non-strings.
 */
export function trimText(value) {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Verifies that an outbound request URL is well-formed and uses `https:` before
 * the request is sent.
 *
 * @param {string} url - Request URL.
 * @returns {void}
 * @throws {Error} - When the URL is malformed or not `https:`.
 */
export function assertHttpsUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Refusing to call the provider with a malformed URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Refusing to call the provider over an insecure (non-HTTPS) URL.");
  }
}

/**
 * Verifies that a followed redirect chain ended on `https:`.
 *
 * @param {object} response - A `fetch` response.
 * @returns {void}
 * @throws {Error} - When the final URL is unparsable or not `https:`.
 */
export function assertSecureResponseUrl(response) {
  const finalUrl = response?.url;
  if (typeof finalUrl !== "string" || !finalUrl) return;

  let protocol;
  try {
    protocol = new URL(finalUrl).protocol;
  } catch {
    throw new Error("The provider returned a response with a malformed URL.");
  }

  if (protocol !== "https:") {
    throw new Error("The provider redirected to an insecure (non-HTTPS) URL. Request blocked.");
  }
}
