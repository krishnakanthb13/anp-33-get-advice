import { jest } from "@jest/globals";
import { fetchAdviceSlip } from "../lib/api/adviceSlip.js";
import { FALLBACK_ADVICE } from "../lib/constants.js";

describe("api/adviceSlip.js", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe("fetchAdviceSlip — Happy Path", () => {
    it("fetches random advice when topic is empty", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "https://api.adviceslip.com/advice",
        json: async () => ({ slip: { advice: "Always drink water." } })
      });

      const result = await fetchAdviceSlip("");
      expect(result).toEqual({ advice: "Always drink water." });
      expect(global.fetch.mock.calls[0][0]).toBe("https://api.adviceslip.com/advice");
    });

    it("searches by encoded topic and picks from slips", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "https://api.adviceslip.com/advice/search/time%20management",
        json: async () => ({ slips: [{ advice: "Start early." }, { advice: "Batch tasks." }] })
      });

      const result = await fetchAdviceSlip("time management", () => 0.9);
      expect(result).toEqual({ advice: "Batch tasks." });
      expect(global.fetch.mock.calls[0][0]).toBe("https://api.adviceslip.com/advice/search/time%20management");
    });
  });

  describe("fetchAdviceSlip — Edge Cases", () => {
    it("returns notFound when search returns a message or empty slips", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "https://api.adviceslip.com/advice/search/xyz",
        json: async () => ({ message: { type: "notice", text: "No advice slips found." } })
      });

      expect(await fetchAdviceSlip("xyz")).toEqual({ advice: "", notFound: true });
    });

    it("falls back to FALLBACK_ADVICE when slip advice is empty", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "https://api.adviceslip.com/advice",
        json: async () => ({ slip: { advice: "" } })
      });

      expect(await fetchAdviceSlip("")).toEqual({ advice: FALLBACK_ADVICE });
    });

    it("decodes HTML entities from the provider payload", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "https://api.adviceslip.com/advice",
        json: async () => ({ slip: { advice: "Don&#39;t &quot;panic&quot; &amp; breathe" } })
      });

      expect(await fetchAdviceSlip("")).toEqual({ advice: 'Don\'t "panic" & breathe' });
    });
  });

  describe("fetchAdviceSlip — Error Handling", () => {
    it("throws a readable error on AbortError timeout", async () => {
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      global.fetch = jest.fn().mockRejectedValue(abortErr);

      await expect(fetchAdviceSlip("")).rejects.toThrow(/did not respond within/i);
    });

    it("throws on non-HTTPS redirect", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "http://api.adviceslip.com/advice",
        json: async () => ({})
      });

      await expect(fetchAdviceSlip("")).rejects.toThrow(/insecure/i);
    });

    it("throws on HTTP error status or invalid JSON", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 503,
        url: "https://api.adviceslip.com/advice"
      });
      await expect(fetchAdviceSlip("")).rejects.toThrow(/503/);

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "https://api.adviceslip.com/advice",
        json: async () => {
          throw new SyntaxError("Unexpected token");
        }
      });
      await expect(fetchAdviceSlip("")).rejects.toThrow(/invalid response/i);
    });

    it("explains a likely CORS/network block when fetch fails", async () => {
      global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

      await expect(fetchAdviceSlip("")).rejects.toThrow(/CORS|blocking/i);
    });
  });
});
