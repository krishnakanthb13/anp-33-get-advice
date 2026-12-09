import { jest } from "@jest/globals";
import {
  alert,
  createNote,
  getApiKey,
  insertMarkdownOrFallback,
  insertNoteContent,
  openNote,
  prompt,
  requireApiKey
} from "../lib/api/amplenote.js";

describe("api/amplenote.js", () => {
  describe("getApiKey & requireApiKey — Happy Path & Edge Cases", () => {
    it("reads and trims a string API key", () => {
      const app = { settings: { "Gemini API Key": "  my-key  " } };
      expect(getApiKey(app)).toBe("my-key");
    });

    it("returns empty string for missing or non-string settings", () => {
      expect(getApiKey({})).toBe("");
      expect(getApiKey({ settings: { "Gemini API Key": 12345 } })).toBe("");
    });

    it("alerts once and returns null when API key is missing", async () => {
      const app = { settings: {}, alert: jest.fn().mockResolvedValue(null) };
      expect(await requireApiKey(app)).toBeNull();
      expect(app.alert).toHaveBeenCalledTimes(1);
    });

    it("returns the API key without alerting when present", async () => {
      const app = { settings: { "Gemini API Key": "valid-key" }, alert: jest.fn() };
      expect(await requireApiKey(app)).toBe("valid-key");
      expect(app.alert).not.toHaveBeenCalled();
    });
  });

  describe("alert, prompt, createNote — Happy Path", () => {
    it("forwards calls to app.*", async () => {
      const app = {
        alert: jest.fn().mockResolvedValue("ok"),
        prompt: jest.fn().mockResolvedValue(["a"]),
        createNote: jest.fn().mockResolvedValue("uuid-1")
      };

      expect(await alert(app, "Hello", { preface: "Get Advice" })).toBe("ok");
      expect(await prompt(app, "Topic?", { inputs: [] })).toEqual(["a"]);
      expect(await createNote(app, "Title", ["-reports/-ai-advice"])).toBe("uuid-1");
    });
  });

  describe("insertNoteContent & openNote — Error Handling", () => {
    it("calls app.insertNoteContent and app.navigate with valid uuid", async () => {
      const app = {
        insertNoteContent: jest.fn().mockResolvedValue(undefined),
        navigate: jest.fn().mockResolvedValue(true)
      };

      await insertNoteContent(app, "uuid-123", "content");
      expect(app.insertNoteContent).toHaveBeenCalledWith({ uuid: "uuid-123" }, "content", { atEnd: true });

      await openNote(app, "uuid-123");
      expect(app.navigate).toHaveBeenCalledWith("https://www.amplenote.com/notes/uuid-123");
    });

    it("throws when uuid is missing or blank", async () => {
      const app = { insertNoteContent: jest.fn(), navigate: jest.fn() };
      await expect(insertNoteContent(app, "", "content")).rejects.toThrow(/missing target note UUID/i);
      await expect(openNote(app, null)).rejects.toThrow(/missing target note UUID/i);
      expect(app.insertNoteContent).not.toHaveBeenCalled();
      expect(app.navigate).not.toHaveBeenCalled();
    });
  });

  describe("insertMarkdownOrFallback — Happy Path & Error Handling", () => {
    it("returns null when replaceSelection succeeds", async () => {
      const app = { context: { replaceSelection: jest.fn().mockResolvedValue(true) } };
      expect(await insertMarkdownOrFallback(app, "> Advice")).toBeNull();
    });

    it("returns markdown fallback when replaceSelection returns false or throws", async () => {
      const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      const appFalse = { context: { replaceSelection: jest.fn().mockResolvedValue(false) } };
      expect(await insertMarkdownOrFallback(appFalse, "> Advice")).toBe("> Advice");

      const appThrow = { context: { replaceSelection: jest.fn().mockRejectedValue(new Error("boom")) } };
      expect(await insertMarkdownOrFallback(appThrow, "> Advice")).toBe("> Advice");
      expect(consoleSpy).toHaveBeenCalledTimes(1);

      consoleSpy.mockRestore();
    });
  });
});
