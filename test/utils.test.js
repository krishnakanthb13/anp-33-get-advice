import {
  ADVICE_TOPICS,
  CUSTOM_TOPIC,
  DEFAULT_TOPIC,
  FALLBACK_ADVICE,
  GEMINI_MODELS,
  NO_PROSE_FALLBACK,
  NO_STEPS_FALLBACK,
  buildInlineAdvicePrompt,
  buildModelOptions,
  buildStructuredAdvicePrompt,
  buildTopicInputs,
  pickRandomTopic,
  resolveTopic
} from "../lib/constants.js";
import {
  assertSecureResponseUrl,
  buildAdviceNoteMarkdown,
  buildNoteTitle,
  formatAdviceMarkdown,
  formatStamp,
  renderAdviceNote,
  sanitizeInline,
  trimText
} from "../lib/utils/index.js";

describe("constants — model & topic helpers", () => {
  describe("buildModelOptions — Happy Path", () => {
    it("excludes legacy models from selectable options", () => {
      const options = buildModelOptions();
      const values = options.map((o) => o.value);
      expect(options.length).toBe(GEMINI_MODELS.filter((m) => !m.legacy).length);
      expect(values).toContain("gemini-3.1-flash-lite");
      expect(values).toContain("gemini-4-hydrogen");
      expect(values).not.toContain("gemini-2.5-flash-lite");
      expect(values).not.toContain("gemini-3.6-flash");
    });
  });

  describe("buildTopicInputs — Happy Path", () => {
    it("returns a topic dropdown with Custom option and a custom text input", () => {
      const inputs = buildTopicInputs();
      expect(inputs).toHaveLength(2);
      expect(inputs[0].type).toBe("select");
      expect(inputs[0].value).toBe(DEFAULT_TOPIC);
      expect(inputs[0].options.some((o) => o.value === CUSTOM_TOPIC)).toBe(true);
      expect(inputs[0].options.length).toBe(ADVICE_TOPICS.length + 1);
      expect(inputs[1].type).toBe("text");
    });
  });

  describe("resolveTopic — Happy Path & Edge Cases", () => {
    const fixedRandom = () => 0;

    it("prefers custom input over dropdown selection", () => {
      expect(resolveTopic("Career", "Negotiating a raise", fixedRandom)).toBe("Negotiating a raise");
    });

    it("returns selected dropdown topic when custom is blank", () => {
      expect(resolveTopic("Resilience", "   ", fixedRandom)).toBe("Resilience");
    });

    it("picks a concrete random topic when Random Topic or Custom is selected without custom text", () => {
      const firstTopic = ADVICE_TOPICS.find((t) => t !== DEFAULT_TOPIC);
      expect(resolveTopic(DEFAULT_TOPIC, "", fixedRandom)).toBe(firstTopic);
      expect(resolveTopic(CUSTOM_TOPIC, "", fixedRandom)).toBe(firstTopic);
      expect(resolveTopic(null, null, fixedRandom)).toBe(firstTopic);
    });

    it("sanitizes newlines and caps overly long custom topics", () => {
      const result = resolveTopic("Focus", "Line1\nLine2\t" + "a".repeat(200), fixedRandom);
      expect(result).not.toContain("\n");
      expect(result.length).toBeLessThanOrEqual(120);
    });
  });

  describe("pickRandomTopic & prompts", () => {
    it("clamps out-of-range random values safely", () => {
      expect(typeof pickRandomTopic(() => -0.5)).toBe("string");
      expect(typeof pickRandomTopic(() => 1.5)).toBe("string");
    });

    it("builds structured and inline prompts with the topic", () => {
      const simple = buildStructuredAdvicePrompt({ topic: "Focus", keepSimple: true });
      const detailed = buildStructuredAdvicePrompt({ topic: "Focus", keepSimple: false });
      const inline = buildInlineAdvicePrompt({ topic: "Focus" });
      expect(simple).toContain("Focus");
      expect(simple).toContain("one short sentence");
      expect(detailed).toContain("two or three sentences");
      expect(inline).toContain("Focus");
    });
  });
});

describe("utils/security.js", () => {
  describe("sanitizeInline — Happy Path & Edge Cases", () => {
    it("collapses whitespace, newlines, control chars, and strips invisible chars", () => {
      expect(sanitizeInline("Hello\u200B\n  world\t\u0000!")).toBe("Hello world !");
    });

    it("returns empty string for non-strings or non-positive maxLength", () => {
      expect(sanitizeInline(null)).toBe("");
      expect(sanitizeInline(123)).toBe("");
      expect(sanitizeInline("abc", 0)).toBe("");
    });

    it("truncates long strings with ellipsis", () => {
      const result = sanitizeInline("abcdefghij", 5);
      expect(result).toBe("abcd…");
    });
  });

  describe("trimText — Happy Path & Edge Cases", () => {
    it("trims strings and returns empty string for non-strings", () => {
      expect(trimText("  hi  ")).toBe("hi");
      expect(trimText(undefined)).toBe("");
      expect(trimText(42)).toBe("");
    });
  });

  describe("assertSecureResponseUrl — Error Handling", () => {
    it("allows https URLs and responses without a url property", () => {
      expect(() => assertSecureResponseUrl({ url: "https://api.adviceslip.com/advice" })).not.toThrow();
      expect(() => assertSecureResponseUrl({})).not.toThrow();
    });

    it("throws on non-https or malformed URLs", () => {
      expect(() => assertSecureResponseUrl({ url: "http://example.com" })).toThrow(/insecure/i);
      expect(() => assertSecureResponseUrl({ url: "not a url" })).toThrow(/malformed/i);
    });
  });
});

describe("utils/datetime.js", () => {
  it("formats stamp and note title deterministically", () => {
    const date = new Date(2026, 11, 9, 13, 5, 7);
    expect(formatStamp(date)).toBe("261209_130507");
    expect(buildNoteTitle("Clarity", "Random Topic", date)).toBe("Clarity — 261209_130507");
    expect(buildNoteTitle("  ", "Random Topic", date)).toBe("Random Topic — 261209_130507");
  });
});

describe("utils/markdown.js", () => {
  it("formats inline advice markdown and falls back on blank input", () => {
    expect(formatAdviceMarkdown("  Breathe slowly.  ")).toBe("> 💡 **Advice:** Breathe slowly.");
    expect(formatAdviceMarkdown("")).toBe(`> 💡 **Advice:** ${FALLBACK_ADVICE}`);
    expect(formatAdviceMarkdown(null)).toBe(`> 💡 **Advice:** ${FALLBACK_ADVICE}`);
  });

  it("renders structured advice note and appends footer", () => {
    const body = renderAdviceNote({
      advice: "Start small.",
      context: "Big goals stall. Small wins build momentum.",
      steps: ["Pick one task.", "Work for 10 minutes."],
      pitfalls: "Perfectionism delays action.",
      topic: "Productivity"
    });
    expect(body).toContain("### Productivity");
    expect(body).toContain("> 💡 **Advice:** Start small.");
    expect(body).toContain("- **Why It Matters**");
    expect(body).toContain("- **Action Steps**");
    expect(body).toContain("- **Pitfalls to Avoid**");

    const full = buildAdviceNoteMarkdown(body, {
      topic: "Productivity",
      keepSimple: false,
      model: "gemini-3.1-flash-lite"
    });
    expect(full).toContain("> Topic: Productivity.");
    expect(full).toContain("> Keep It Simple: false.");
    expect(full).toContain("> Model: gemini-3.1-flash-lite.");
  });

  it("uses fallbacks when structured fields are empty", () => {
    const body = renderAdviceNote({
      advice: "Keep going.",
      context: "",
      steps: [],
      pitfalls: "",
      topic: ""
    });
    expect(body).toContain(`### ${DEFAULT_TOPIC}`);
    expect(body).toContain(NO_PROSE_FALLBACK);
    expect(body).toContain(NO_STEPS_FALLBACK);
  });
});
