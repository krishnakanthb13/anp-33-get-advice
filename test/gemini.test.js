import { jest } from "@jest/globals";
import {
  GeminiError,
  describeError,
  extractText,
  generateContent,
  generateContentWithRetry,
  generateStructuredAdvice,
  generateStructuredFields,
  isRetryable
} from "../lib/api/gemini.js";
import { EXTENDED_ADVICE_FIELDS, EXTENDED_ADVICE_SCHEMA, INLINE_ADVICE_SCHEMA } from "../lib/constants.js";

function okGeminiResponse(text) {
  return {
    ok: true,
    status: 200,
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] })
  };
}

describe("api/gemini.js", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe("helpers — extractText, describeError, isRetryable", () => {
    it("extracts trimmed text from candidates", () => {
      expect(extractText({ candidates: [{ content: { parts: [{ text: "  hi  " }] } }] })).toBe("hi");
      expect(extractText({})).toBe("");
    });

    it("describes 401/403, 429, blocked, and generic API errors", () => {
      expect(describeError(401, null)).toMatch(/API key/i);
      expect(describeError(429, null)).toMatch(/rate limit/i);
      expect(describeError(200, { promptFeedback: { blockReason: "SAFETY" } })).toMatch(/SAFETY/);
      expect(describeError(500, { error: { message: "Server oops" } })).toContain("Server oops");
    });

    it("identifies retryable GeminiError statuses", () => {
      expect(isRetryable(new GeminiError("overload", 503))).toBe(true);
      expect(isRetryable(new GeminiError("bad key", 401))).toBe(false);
      expect(isRetryable(new Error("generic"))).toBe(false);
    });
  });

  describe("generateContent — Happy Path & Security", () => {
    it("sends API key in x-goog-api-key header and returns generated text", async () => {
      global.fetch = jest.fn().mockResolvedValue(okGeminiResponse("Focus on one thing."));

      const text = await generateContent({
        apiKey: "secret-key",
        model: "gemini-3.1-flash-lite",
        prompt: "Give advice"
      });

      expect(text).toBe("Focus on one thing.");
      const [url, init] = global.fetch.mock.calls[0];
      expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent");
      expect(url).not.toContain("secret-key");
      expect(init.headers["x-goog-api-key"]).toBe("secret-key");
    });
  });

  describe("generateContent — Error Handling", () => {
    it("rejects missing API key with 401", async () => {
      await expect(generateContent({ apiKey: "", model: "gemini-3.1-flash-lite", prompt: "hi" })).rejects.toMatchObject({
        status: 401
      });
    });

    it("rejects non-HTTPS redirect", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        url: "http://evil.example.com",
        json: async () => ({})
      });

      await expect(
        generateContent({ apiKey: "key", model: "gemini-3.1-flash-lite", prompt: "hi" })
      ).rejects.toThrow(/insecure/i);
    });

    it("maps AbortError to 504 timeout", async () => {
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      global.fetch = jest.fn().mockRejectedValue(abortErr);

      await expect(
        generateContent({ apiKey: "key", model: "gemini-3.1-flash-lite", prompt: "hi", timeoutMs: 1000 })
      ).rejects.toMatchObject({ status: 504 });
    });
  });

  describe("generateContentWithRetry — Fallback & Abort", () => {
    it("falls back to the next model on 503 and succeeds", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
        .mockResolvedValueOnce(okGeminiResponse("Recovered!"));

      const text = await generateContentWithRetry({
        apiKey: "key",
        models: ["gemini-4-hydrogen", "gemini-3.1-flash-lite"],
        attempts: 1,
        retryDelayMs: 0,
        prompt: "hi"
      });

      expect(text).toBe("Recovered!");
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });

    it("stops immediately on non-retryable 401", async () => {
      global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });

      await expect(
        generateContentWithRetry({
          apiKey: "bad",
          models: ["gemini-4-hydrogen", "gemini-3.1-flash-lite"],
          attempts: 2,
          retryDelayMs: 0,
          prompt: "hi"
        })
      ).rejects.toMatchObject({ status: 401 });
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe("structured generators — Happy Path & Error Handling", () => {
    it("parses fenced JSON in generateStructuredAdvice", async () => {
      global.fetch = jest.fn().mockResolvedValue(okGeminiResponse('```json\n{"advice":"Sleep 8 hours."}\n```'));

      const result = await generateStructuredAdvice({
        apiKey: "key",
        models: ["gemini-3.1-flash-lite"],
        attempts: 1,
        retryDelayMs: 0,
        prompt: "hi",
        responseSchema: INLINE_ADVICE_SCHEMA
      });

      expect(result).toEqual({ advice: "Sleep 8 hours." });
    });

    it("normalizes and sanitizes fields in generateStructuredFields", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        okGeminiResponse(
          JSON.stringify({
            advice: "Plan\ntomorrow.",
            context: "Clarity reduces stress.",
            steps: "Write 3 priorities.",
            pitfalls: "Overcommitting."
          })
        )
      );

      const result = await generateStructuredFields({
        apiKey: "key",
        models: ["gemini-3.1-flash-lite"],
        attempts: 1,
        retryDelayMs: 0,
        prompt: "hi",
        responseSchema: EXTENDED_ADVICE_SCHEMA,
        fields: EXTENDED_ADVICE_FIELDS
      });

      expect(result).toEqual({
        advice: "Plan tomorrow.",
        context: "Clarity reduces stress.",
        steps: ["Write 3 priorities."],
        pitfalls: "Overcommitting."
      });
    });

    it("throws on invalid JSON from Gemini", async () => {
      global.fetch = jest.fn().mockResolvedValue(okGeminiResponse("not-json"));

      await expect(
        generateStructuredAdvice({
          apiKey: "key",
          models: ["gemini-3.1-flash-lite"],
          attempts: 1,
          retryDelayMs: 0,
          prompt: "hi",
          responseSchema: INLINE_ADVICE_SCHEMA
        })
      ).rejects.toThrow(/not valid JSON/i);
    });
  });
});
