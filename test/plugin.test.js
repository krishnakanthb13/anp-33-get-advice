import { jest } from "@jest/globals";
import plugin from "../get-advice.js";
import { DEFAULT_GEMINI_MODEL } from "../lib/constants.js";

function createMockApp(overrides = {}) {
  return {
    settings: { "Gemini API Key": "test-key" },
    alert: jest.fn().mockResolvedValue(null),
    prompt: jest.fn(),
    createNote: jest.fn().mockResolvedValue("note-uuid"),
    insertNoteContent: jest.fn().mockResolvedValue(undefined),
    deleteNote: jest.fn().mockResolvedValue(true),
    navigate: jest.fn().mockResolvedValue(true),
    context: { replaceSelection: jest.fn().mockResolvedValue(true), setStatus: jest.fn() },
    ...overrides
  };
}

function mockGeminiJson(payload) {
  return jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] })
  });
}

const ADVICE_FIELDS = {
  advice: "Focus on one priority each morning.",
  context: "Context switching drains mental energy.",
  steps: ["Pick one must-do task.", "Block 60 minutes before checking messages."],
  pitfalls: "Trying to multitask five goals at once."
};

describe("get-advice.js plugin entry point", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("registers insertText and appOption actions", () => {
    expect(Object.keys(plugin.insertText)).toEqual(["AdviceSlip", "AI Advice"]);
    expect(Object.keys(plugin.appOption)).toEqual(["AI Advice Note"]);
  });

  describe("AdviceSlip (insertText)", () => {
    it("inserts random advice when prompt is left blank", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "https://api.adviceslip.com/advice",
        json: async () => ({ slip: { advice: "Measure twice, cut once." } })
      });
      const app = createMockApp({ prompt: jest.fn().mockResolvedValue("") });

      const result = await plugin.insertText["AdviceSlip"](app);

      expect(result).toBeNull();
      expect(app.context.replaceSelection).toHaveBeenCalledWith("> 💡 **Advice:** Measure twice, cut once.");
    });

    it("returns null without fetching when user cancels prompt", async () => {
      global.fetch = jest.fn();
      const app = createMockApp({ prompt: jest.fn().mockResolvedValue(null) });

      expect(await plugin.insertText["AdviceSlip"](app)).toBeNull();
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it("alerts when no advice is found for a searched topic", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        url: "https://api.adviceslip.com/advice/search/unicorn",
        json: async () => ({ message: { type: "notice", text: "No advice slips found." } })
      });
      const app = createMockApp({ prompt: jest.fn().mockResolvedValue("unicorn") });

      expect(await plugin.insertText["AdviceSlip"](app)).toBeNull();
      expect(app.alert).toHaveBeenCalledWith('No advice found for "unicorn".', { preface: "Get Advice" });
    });
  });

  describe("AI Advice (insertText)", () => {
    it("inserts Gemini advice at cursor without prompting", async () => {
      global.fetch = mockGeminiJson({ advice: "Take a 5-minute walk when stuck." });
      const app = createMockApp();

      const result = await plugin.insertText["AI Advice"](app);

      expect(result).toBeNull();
      expect(app.prompt).not.toHaveBeenCalled();
      expect(app.context.replaceSelection).toHaveBeenCalledWith(
        "> 💡 **Advice:** Take a 5-minute walk when stuck."
      );
    });

    it("alerts and returns null when API key is missing", async () => {
      const app = createMockApp({ settings: {} });

      expect(await plugin.insertText["AI Advice"](app)).toBeNull();
      expect(app.alert).toHaveBeenCalledTimes(1);
    });
  });

  describe("AI Advice Note (appOption)", () => {
    it("creates a structured advice note with custom topic and navigates to it", async () => {
      global.fetch = mockGeminiJson(ADVICE_FIELDS);
      const app = createMockApp({
        prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "custom", "Deep Work", true])
      });

      await plugin.appOption["AI Advice Note"](app);

      expect(app.createNote).toHaveBeenCalledWith(expect.stringMatching(/^Deep Work — /), ["-reports/-ai-advice"]);
      expect(app.insertNoteContent).toHaveBeenCalledWith(
        { uuid: "note-uuid" },
        expect.stringContaining("### Deep Work"),
        { atEnd: true }
      );
      expect(app.insertNoteContent).toHaveBeenCalledWith(
        { uuid: "note-uuid" },
        expect.stringContaining("> Keep It Simple: true."),
        { atEnd: true }
      );
      expect(app.navigate).toHaveBeenCalledWith("https://www.amplenote.com/notes/note-uuid");
    });

    it("alerts cancellation and aborts when user cancels prompt", async () => {
      const app = createMockApp({ prompt: jest.fn().mockResolvedValue(null) });

      await plugin.appOption["AI Advice Note"](app);

      expect(app.alert).toHaveBeenCalledWith(
        "Operation has been cancelled. Tata! Bye Bye! Cya!",
        { preface: "Get Advice" }
      );
      expect(app.createNote).not.toHaveBeenCalled();
    });

    it("treats a string checkbox value as false", async () => {
      global.fetch = mockGeminiJson(ADVICE_FIELDS);
      const app = createMockApp({
        prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Career", "", "false"])
      });

      await plugin.appOption["AI Advice Note"](app);

      expect(app.insertNoteContent).toHaveBeenCalledWith(
        { uuid: "note-uuid" },
        expect.stringContaining("> Keep It Simple: false."),
        { atEnd: true }
      );
    });

    it("alerts when the options prompt returns an unexpected shape", async () => {
      global.fetch = jest.fn();
      const app = createMockApp({ prompt: jest.fn().mockResolvedValue("unexpected") });

      await plugin.appOption["AI Advice Note"](app);

      expect(app.alert).toHaveBeenCalledWith(
        expect.stringContaining("Could not read your advice options."),
        { preface: "Get Advice" }
      );
      expect(app.createNote).not.toHaveBeenCalled();
    });

    it("removes the new note when writing its content fails", async () => {
      global.fetch = mockGeminiJson(ADVICE_FIELDS);
      const app = createMockApp({
        prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Focus", "", false]),
        insertNoteContent: jest.fn().mockRejectedValue(new Error("write failed"))
      });

      await plugin.appOption["AI Advice Note"](app);

      expect(app.deleteNote).toHaveBeenCalledWith({ uuid: "note-uuid" });
      expect(app.alert).toHaveBeenCalledWith(
        expect.stringContaining("The empty note was removed."),
        { preface: "Get Advice" }
      );
      expect(app.navigate).not.toHaveBeenCalled();
    });

    it("alerts when the saved note cannot be opened", async () => {
      global.fetch = mockGeminiJson(ADVICE_FIELDS);
      const app = createMockApp({
        prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Career", "", false]),
        navigate: jest.fn().mockResolvedValue(false)
      });

      await plugin.appOption["AI Advice Note"](app);

      expect(app.alert).toHaveBeenCalledWith(
        expect.stringContaining("could not be opened"),
        { preface: "Get Advice" }
      );
      expect(app.deleteNote).not.toHaveBeenCalled();
    });

    it("reports progress via setStatus instead of a blocking started alert", async () => {
      global.fetch = mockGeminiJson(ADVICE_FIELDS);
      const app = createMockApp({
        prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Career", "", false])
      });

      await plugin.appOption["AI Advice Note"](app);

      expect(app.context.setStatus).toHaveBeenCalledWith("Generating your advice note…");
      expect(app.alert).not.toHaveBeenCalledWith(
        expect.stringContaining("Operation has started"),
        expect.anything()
      );
    });
  });
});
