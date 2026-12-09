(() => {
// anp-33-get-advice/lib/utils/security.js
var INVISIBLE_CHARS = /[\u00AD\u061C\u180E\u200B\uFEFF]/g;
var UNSAFE_CHARS = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u2028-\u202F\u2066-\u2069]/g;
function sanitizeInline(value, maxLength = 500) {
  if (typeof value !== "string") return "";
  if (maxLength <= 0) return "";
  const cleaned = value.replace(INVISIBLE_CHARS, "").replace(UNSAFE_CHARS, " ").replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;
  const truncated = Array.from(cleaned).slice(0, Math.max(0, maxLength - 1)).join("");
  return `${truncated.trimEnd()}\u2026`;
}
function trimText(value) {
  return typeof value === "string" ? value.trim() : "";
}
function assertSecureResponseUrl(response) {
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

// anp-33-get-advice/lib/constants.js
var PLUGIN_NAME = "Get Advice";
var SETTING_API_KEY = "Gemini API Key";
var TAG_ADVICE_REPORTS = "-reports/-ai-advice";
var ADVICE_SLIP_BASE_URL = "https://api.adviceslip.com/advice";
var ADVICE_TIMEOUT_MS = 12e3;
var ADVICE_TEXT_MAX_LENGTH = 500;
var ADVICE_PROSE_MAX_LENGTH = 800;
var TOPIC_MAX_LENGTH = 120;
var ERROR_MESSAGE_MAX_LENGTH = 300;
var FALLBACK_ADVICE = "Unable to fetch advice. Please try again later.";
var GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
var GEMINI_SAFETY_SETTINGS = [
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_LOW_AND_ABOVE" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_LOW_AND_ABOVE" },
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_LOW_AND_ABOVE" }
];
var GEMINI_MODELS = [
  {
    label: "Gemini 3.1 Flash Lite (15 RPM / 500 RPD) - Recommended",
    value: "gemini-3.1-flash-lite"
  },
  {
    label: "Gemini 3.5 Flash Lite (15 RPM / 500 RPD)",
    value: "gemini-3.5-flash-lite"
  },
  {
    label: "Gemini 4 Hydrogen (5 RPM / 20 RPD) - Newest",
    value: "gemini-4-hydrogen"
  },
  {
    label: "Gemini 3.8 Flash (5 RPM / 20 RPD)",
    value: "gemini-3.8-flash"
  },
  {
    label: "Gemini 3 Flash (5 RPM / 20 RPD)",
    value: "gemini-3-flash-preview"
  },
  {
    label: "Gemini 3.6 Flash (5 RPM / 20 RPD) - Legacy, shutting down Jan 28 2027",
    value: "gemini-3.6-flash",
    legacy: true
  },
  {
    label: "Gemini 2.5 Flash Lite (10 RPM / 20 RPD) - Legacy, retired",
    value: "gemini-2.5-flash-lite",
    legacy: true
  }
];
var DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";
function buildModelOptions() {
  return GEMINI_MODELS.filter((model) => !model.legacy).map(({ label, value }) => ({ label, value }));
}
var GEMINI_FLASH_LITE_CHAIN = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];
var GEMINI_RETRY_ATTEMPTS = 2;
var GEMINI_RETRY_DELAY_MS = 800;
var GEMINI_TEMPERATURE = 0.9;
var GEMINI_MAX_OUTPUT_TOKENS = 2048;
var GEMINI_INLINE_MAX_OUTPUT_TOKENS = 512;
var GEMINI_TIMEOUT_MS = 45e3;
var AI_DISCLAIMER = "Advice Generation to start with. Disclaimer: Please be aware that humans may review or read any shared content to ensure compliance, quality, and accuracy in accordance with Gemini's policies.";
var DEFAULT_TOPIC = "Random Topic";
var NO_STEPS_FALLBACK = "No steps returned.";
var NO_PROSE_FALLBACK = "No details returned.";
var CUSTOM_TOPIC = "custom";
var ADVICE_TOPICS = [
  "Random Topic",
  "Self-Love",
  "Confidence",
  "Motivation",
  "Success",
  "Health",
  "Happiness",
  "Personal Growth",
  "Clarity",
  "Spirituality",
  "Relationships",
  "Career",
  "Mindfulness",
  "Resilience",
  "Inner Peace",
  "Abundance",
  "Productivity",
  "Focus",
  "Leadership",
  "Creativity",
  "Decision Making",
  "Stress Management",
  "Time Management",
  "Communication"
];
var TOPIC_POOL = ADVICE_TOPICS.filter((topic) => topic !== DEFAULT_TOPIC);
function pickRandomTopic(random = Math.random) {
  const index = Math.floor(random() * TOPIC_POOL.length);
  const clamped = Math.min(Math.max(index, 0), TOPIC_POOL.length - 1);
  return TOPIC_POOL[clamped];
}
function buildTopicInputs() {
  return [
    {
      label: "Advice Topic",
      type: "select",
      value: DEFAULT_TOPIC,
      options: [
        ...ADVICE_TOPICS.map((topic) => ({ label: topic, value: topic })),
        { label: "Custom\u2026", value: CUSTOM_TOPIC }
      ]
    },
    {
      label: "Custom Requirement (optional - overrides the dropdown)",
      type: "text",
      placeholder: "Eg: Practical advice for staying calm before a big presentation"
    }
  ];
}
function resolveTopic(topic, custom, random = Math.random) {
  const typed = sanitizeInline(custom, TOPIC_MAX_LENGTH);
  if (typed) return typed;
  const selected = sanitizeInline(topic, TOPIC_MAX_LENGTH);
  if (!selected || selected === CUSTOM_TOPIC || selected === DEFAULT_TOPIC) {
    return pickRandomTopic(random);
  }
  return selected;
}
function buildStructuredAdvicePrompt({ topic, keepSimple }) {
  const brevity = keepSimple ? "Keep the context and pitfalls to one short sentence each, and return 2 or 3 very short steps." : "Give the context and pitfalls two or three sentences each, and return 3 or 4 actionable steps.";
  return `Give practical, thoughtful advice on the topic: ${topic}.

Return:
- advice: one clear, memorable core piece of advice (under 240 characters).
- context: why this advice matters and what problem or situation it addresses.
- steps: an array of concrete steps a person can take immediately to apply this advice.
- pitfalls: common mistakes to avoid when applying this advice.

${brevity}
Do not use markdown inside any field.`;
}
var EXTENDED_ADVICE_SCHEMA = {
  type: "object",
  properties: {
    advice: { type: "string" },
    context: { type: "string" },
    steps: { type: "array", items: { type: "string" } },
    pitfalls: { type: "string" }
  },
  required: ["advice", "context", "steps", "pitfalls"]
};
var EXTENDED_ADVICE_FIELDS = {
  advice: "string",
  context: "string",
  steps: "string[]",
  pitfalls: "string"
};
function buildInlineAdvicePrompt({ topic }) {
  return `Give one concise, practical, memorable piece of advice about: ${topic}.
Keep the advice under 220 characters. Do not add extra explanation or commentary.`;
}
var INLINE_ADVICE_SCHEMA = {
  type: "object",
  properties: {
    advice: { type: "string" }
  },
  required: ["advice"]
};

// anp-33-get-advice/lib/api/amplenote.js
var MISSING_API_KEY_MESSAGE = 'No Gemini API key found. Add a "Gemini API Key" setting to this plugin note (get one at https://aistudio.google.com/app/apikey), then try again.';
function getApiKey(app) {
  const value = app?.settings?.[SETTING_API_KEY];
  return typeof value === "string" ? value.trim() : "";
}
async function requireApiKey(app) {
  const apiKey = getApiKey(app);
  if (apiKey) return apiKey;
  await alert(app, MISSING_API_KEY_MESSAGE, { preface: PLUGIN_NAME });
  return null;
}
async function alert(app, message, options = {}) {
  return app.alert(message, options);
}
async function prompt(app, message, options) {
  return app.prompt(message, options);
}
async function createNote(app, name, tags) {
  return app.createNote(name, tags);
}
async function insertNoteContent(app, uuid, content) {
  if (typeof uuid !== "string" || !uuid.trim()) {
    throw new Error("Cannot insert content: missing target note UUID.");
  }
  return app.insertNoteContent({ uuid }, content, { atEnd: true });
}
async function insertMarkdownOrFallback(app, markdown) {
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
async function openNote(app, uuid) {
  if (typeof uuid !== "string" || !uuid.trim()) {
    throw new Error("Cannot open note: missing target note UUID.");
  }
  await app.navigate(`https://www.amplenote.com/notes/${uuid}`);
}

// anp-33-get-advice/lib/api/gemini.js
var RETRYABLE_STATUSES = /* @__PURE__ */ new Set([0, 429, 500, 502, 503, 504]);
var GeminiError = class extends Error {
  /**
   * @param {string} message - User-facing message.
   * @param {number} status - HTTP status code (0 for network/timeout failures).
   */
  constructor(message, status) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
  }
};
function isRetryable(err) {
  return err instanceof GeminiError && RETRYABLE_STATUSES.has(err.status);
}
function extractText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const textPart = parts.find((part) => typeof part?.text === "string");
  return textPart ? textPart.text.trim() : "";
}
function describeError(status, data) {
  const apiMessage = sanitizeInline(data?.error?.message, ERROR_MESSAGE_MAX_LENGTH);
  const blocked = sanitizeInline(data?.promptFeedback?.blockReason, ERROR_MESSAGE_MAX_LENGTH);
  if (status === 401 || status === 403) {
    return 'Gemini rejected the API key. Check the "Gemini API Key" setting in the plugin note.';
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
    `Gemini did not respond within ${Math.round(timeoutMs / 1e3)}s. Try again or pick a faster model.`,
    504
  );
}
function describeEmptyResponse(data) {
  const reason = sanitizeInline(data?.candidates?.[0]?.finishReason, ERROR_MESSAGE_MAX_LENGTH);
  if (reason === "MAX_TOKENS") {
    return "Gemini hit the output token limit before finishing. Try again or pick a model with a larger budget.";
  }
  if (reason === "SAFETY" || reason === "RECITATION") {
    return `Gemini blocked this response (${reason}). Try a different topic.`;
  }
  return "Gemini returned an empty response. Try a different topic or model.";
}
async function generateContent({
  apiKey,
  model,
  prompt: prompt2,
  responseSchema,
  maxOutputTokens = GEMINI_MAX_OUTPUT_TOKENS,
  temperature = GEMINI_TEMPERATURE,
  timeoutMs = GEMINI_TIMEOUT_MS
}) {
  if (!apiKey) {
    throw new GeminiError('No Gemini API key configured. Add a "Gemini API Key" setting to the plugin note.', 401);
  }
  const url = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`;
  const generationConfig = { temperature, maxOutputTokens };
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
          contents: [{ role: "user", parts: [{ text: prompt2 }] }],
          safetySettings: GEMINI_SAFETY_SETTINGS,
          generationConfig
        }),
        signal: controller.signal
      });
    } catch (err) {
      if (err?.name === "AbortError") throw timeoutError(timeoutMs);
      const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
      throw new GeminiError(detail ? `Could not reach Gemini: ${detail}` : "Could not reach Gemini.", 0);
    }
    assertSecureResponseUrl(response);
    let data = null;
    try {
      data = await response.json();
    } catch (err) {
      if (err?.name === "AbortError") throw timeoutError(timeoutMs);
      data = null;
    }
    if (!response.ok) {
      throw new GeminiError(describeError(response.status, data), response.status);
    }
    if (data?.promptFeedback?.blockReason) {
      throw new GeminiError(describeError(response.status, data), response.status);
    }
    const text = extractText(data);
    if (!text) {
      throw new GeminiError(describeEmptyResponse(data), response.status);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}
async function generateContentWithRetry({
  models = GEMINI_FLASH_LITE_CHAIN,
  attempts = GEMINI_RETRY_ATTEMPTS,
  retryDelayMs = GEMINI_RETRY_DELAY_MS,
  ...params
}) {
  if (!models.length) {
    throw new GeminiError("No Gemini models configured.", 0);
  }
  let lastError = null;
  for (const model of models) {
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        return await generateContent({ ...params, model });
      } catch (err) {
        lastError = err;
        if (!isRetryable(err)) throw err;
        const hasAnotherAttempt = attempt < attempts;
        if (hasAnotherAttempt) {
          await delay(retryDelayMs * attempt);
        }
      }
    }
  }
  const tried = models.join(", ");
  throw new GeminiError(
    `${lastError?.message || "Gemini request failed."} (Tried: ${tried}. All attempts were overloaded or rate limited.)`,
    lastError?.status ?? 503
  );
}
function parseJsonObject(raw) {
  const text = raw.trim().replace(/^```[a-zA-Z]*\s*/, "").replace(/\s*```$/, "");
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Gemini returned a response that was not valid JSON. Try again.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Gemini returned an unexpected response shape. Try again.");
  }
  return parsed;
}
async function generateStructuredAdvice({
  responseSchema,
  maxOutputTokens = GEMINI_INLINE_MAX_OUTPUT_TOKENS,
  ...params
}) {
  const raw = await generateContentWithRetry({ ...params, responseSchema, maxOutputTokens });
  const parsed = parseJsonObject(raw);
  const advice = sanitizeInline(parsed.advice, ADVICE_TEXT_MAX_LENGTH);
  if (!advice) {
    throw new Error("Gemini returned empty advice. Try a different topic.");
  }
  return { advice };
}
var FIELD_MAX_LENGTHS = {
  advice: ADVICE_TEXT_MAX_LENGTH
};
function normalizeField(value, type, maxLength) {
  if (type === "string[]") {
    const items = Array.isArray(value) ? value : [value];
    return items.filter((item) => typeof item === "string").map((item) => sanitizeInline(item, maxLength)).filter(Boolean);
  }
  return sanitizeInline(value, maxLength);
}
async function generateStructuredFields({ responseSchema, fields, ...params }) {
  const raw = await generateContentWithRetry({ ...params, responseSchema });
  const parsed = parseJsonObject(raw);
  const result = {};
  for (const [field, type] of Object.entries(fields)) {
    result[field] = normalizeField(parsed[field], type, FIELD_MAX_LENGTHS[field] ?? ADVICE_PROSE_MAX_LENGTH);
  }
  if (!result.advice) {
    throw new Error("Gemini returned empty advice. Try a different topic.");
  }
  return result;
}

// anp-33-get-advice/lib/api/adviceSlip.js
async function fetchAdviceSlip(topic = "", random = Math.random) {
  const query = sanitizeInline(topic, TOPIC_MAX_LENGTH);
  const url = query ? `${ADVICE_SLIP_BASE_URL}/search/${encodeURIComponent(query)}` : ADVICE_SLIP_BASE_URL;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ADVICE_TIMEOUT_MS);
  try {
    let response;
    try {
      response = await fetch(url, { cache: "no-store", signal: controller.signal });
    } catch (err) {
      if (err?.name === "AbortError") {
        throw new Error(`Advice Slip did not respond within ${Math.round(ADVICE_TIMEOUT_MS / 1e3)}s. Please try again.`);
      }
      throw new Error(err?.message ? `Could not reach Advice Slip: ${err.message}` : "Could not reach Advice Slip.");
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
        throw new Error(`Advice Slip did not respond within ${Math.round(ADVICE_TIMEOUT_MS / 1e3)}s. Please try again.`);
      }
      throw new Error("Advice Slip returned an invalid response. Please try again.");
    }
    if (query) {
      if (data?.message || !Array.isArray(data?.slips) || data.slips.length === 0) {
        return { advice: "", notFound: true };
      }
      const index = Math.floor(random() * data.slips.length);
      const clamped = Math.min(Math.max(index, 0), data.slips.length - 1);
      const picked = sanitizeInline(data.slips[clamped]?.advice, ADVICE_TEXT_MAX_LENGTH);
      return { advice: picked || FALLBACK_ADVICE };
    }
    const advice = sanitizeInline(data?.slip?.advice, ADVICE_TEXT_MAX_LENGTH);
    return { advice: advice || FALLBACK_ADVICE };
  } finally {
    clearTimeout(timer);
  }
}

// anp-33-get-advice/lib/utils/datetime.js
var pad = (value) => String(value).padStart(2, "0");
function formatStamp(date = /* @__PURE__ */ new Date()) {
  const yymmdd = `${pad(date.getFullYear() % 100)}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const hhmmss = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `${yymmdd}_${hhmmss}`;
}
function buildNoteTitle(topic, fallback, date = /* @__PURE__ */ new Date()) {
  const subject = trimText(topic) || fallback;
  return `${subject} \u2014 ${formatStamp(date)}`;
}

// anp-33-get-advice/lib/utils/markdown.js
function formatAdviceMarkdown(advice) {
  return `> \u{1F4A1} **Advice:** ${trimText(advice) || FALLBACK_ADVICE}`;
}
function bullet(text, depth = 0) {
  return `${"  ".repeat(depth)}- ${text}`;
}
function bulletSection(label, items) {
  const lines = [bullet(`**${label}**`)];
  for (const item of items) lines.push(bullet(item, 1));
  return lines.join("\n");
}
function toSentences(text) {
  return (trimText(text).match(/[^.!?]*[.!?]+|[^.!?]+$/g) || []).map((sentence) => sentence.trim()).filter(Boolean);
}
function renderAdviceNote({ advice, context, steps, pitfalls, topic }) {
  const heading = trimText(topic) || DEFAULT_TOPIC;
  const actionSteps = (Array.isArray(steps) ? steps : [steps]).map((step) => trimText(step)).filter(Boolean);
  const contexts = toSentences(context);
  const pitfallList = toSentences(pitfalls);
  const sections = [
    bulletSection("Why It Matters", contexts.length ? contexts : [NO_PROSE_FALLBACK]),
    bulletSection("Action Steps", actionSteps.length ? actionSteps : [NO_STEPS_FALLBACK]),
    bulletSection("Pitfalls to Avoid", pitfallList.length ? pitfallList : [NO_PROSE_FALLBACK])
  ];
  return [`### ${heading}`, "", `> \u{1F4A1} **Advice:** ${trimText(advice)}`, "", sections.join("\n\n")].join("\n");
}
function buildAdviceNoteMarkdown(body, { topic, keepSimple, model }) {
  const subject = trimText(topic) || DEFAULT_TOPIC;
  const footer = [
    "",
    `> Topic: ${subject}.`,
    `> Keep It Simple: ${keepSimple}.`,
    `> Model: ${model}.`
  ].join("\n");
  return `${trimText(body)}
${footer}`;
}

// anp-33-get-advice/lib/features/adviceSlip.js
async function runAdviceSlip(app) {
  let topicInput;
  try {
    topicInput = await prompt(app, "Enter topic (Leave blank for Random)");
  } catch (err) {
    const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
    await alert(app, detail ? `Could not read topic.

${detail}` : "Could not read topic.", {
      preface: PLUGIN_NAME
    });
    return null;
  }
  if (topicInput === null) return null;
  const topic = sanitizeInline(topicInput, TOPIC_MAX_LENGTH);
  try {
    const { advice, notFound } = await fetchAdviceSlip(topic);
    if (notFound) {
      await alert(app, `No advice found for "${topic}".`, { preface: PLUGIN_NAME });
      return null;
    }
    return await insertMarkdownOrFallback(app, formatAdviceMarkdown(advice));
  } catch (err) {
    const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
    await alert(app, detail ? `Could not fetch advice.

${detail}` : "Could not fetch advice.", {
      preface: PLUGIN_NAME
    });
    return null;
  }
}

// anp-33-get-advice/lib/features/aiAdvice.js
async function alertFailure(app, summary, err) {
  const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
  await alert(app, detail ? `${summary}

${detail}` : summary, { preface: PLUGIN_NAME });
}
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
  const [model, topic, custom, keepSimple] = result;
  return {
    model: model || DEFAULT_GEMINI_MODEL,
    topic: resolveTopic(topic, custom),
    keepSimple: Boolean(keepSimple)
  };
}
async function runAiAdvice(app) {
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
    const summary = uuid ? `Could not write the advice into the new note (${uuid}).` : "Could not create the advice note.";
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

// anp-33-get-advice/lib/features/inlineAiAdvice.js
async function runInlineAiAdvice(app) {
  const apiKey = await requireApiKey(app);
  if (!apiKey) return null;
  try {
    const { advice } = await generateStructuredAdvice({
      apiKey,
      prompt: buildInlineAdvicePrompt({ topic: pickRandomTopic() }),
      responseSchema: INLINE_ADVICE_SCHEMA
    });
    return await insertMarkdownOrFallback(app, formatAdviceMarkdown(advice));
  } catch (err) {
    const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
    await alert(app, detail ? `Advice generation failed.

${detail}` : "Advice generation failed.", {
      preface: PLUGIN_NAME
    });
    return null;
  }
}

// anp-33-get-advice/get-advice.js
var plugin = {
  insertText: {
    "AdviceSlip": runAdviceSlip,
    "AI Advice": runInlineAiAdvice
  },
  appOption: {
    "AI Advice Note": runAiAdvice
  }
};
var get_advice_default = plugin;


return get_advice_default;
})()