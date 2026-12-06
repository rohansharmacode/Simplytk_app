
import {
  assertValidBody,
  daysWritten,
  DIARY_PROMPTS,
  isValidMood,
  MAX_DIARY_CHARS,
  moodLabel,
  PREVIEW_CHARS,
  previewOf,
  promptForDay,
  wordCount,
} from "../self-improvement/diary";

describe("prompts", () => {
  it("gives the same prompt every time for a given day", () => {
    // A prompt that changes on reload would move under somebody halfway
    // through answering it.
    expect(promptForDay("2026-08-21")).toBe(promptForDay("2026-08-21"));
  });

  it("does not repeat within a week", () => {
    const week = new Set(
      Array.from({ length: 7 }, (_, index) => promptForDay(`2026-08-${String(index + 10)}`)),
    );
    expect(week.size).toBe(7);
  });

  it("walks the whole bank rather than favouring one end", () => {
    const seen = new Set<string>();
    for (let index = 0; index < DIARY_PROMPTS.length; index += 1) {
      const day = new Date(Date.UTC(2026, 0, 1) + index * 86_400_000).toISOString().slice(0, 10);
      seen.add(promptForDay(day));
    }
    expect(seen.size).toBe(DIARY_PROMPTS.length);
  });

  it("handles a day before the epoch without falling off the end of the bank", () => {
    // Negative modulo in JavaScript is the trap here.
    expect(DIARY_PROMPTS).toContain(promptForDay("1969-01-01"));
  });
});

describe("what can be saved", () => {
  it("refuses an entry that is only whitespace", () => {
    expect(() => assertValidBody("   \n  ")).toThrow(/Write something/);
    expect(() => assertValidBody("")).toThrow(/Write something/);
  });

  it("keeps the line breaks inside an entry and trims only the end", () => {
    // Somebody's paragraph breaks are part of what they wrote.
    expect(assertValidBody("one\n\ntwo   \n")).toBe("one\n\ntwo");
  });

  it("refuses an entry past the column limit", () => {
    expect(assertValidBody("a".repeat(MAX_DIARY_CHARS))).toHaveLength(MAX_DIARY_CHARS);
    expect(() => assertValidBody("a".repeat(MAX_DIARY_CHARS + 1))).toThrow(/too long/);
  });

  it("takes a mood only from the five offered", () => {
    expect(isValidMood(3)).toBe(true);
    expect(isValidMood(0)).toBe(false);
    expect(isValidMood(6)).toBe(false);
    expect(isValidMood(2.5)).toBe(false);
    expect(isValidMood("3")).toBe(false);
    expect(moodLabel(null)).toBe("Not said");
    expect(moodLabel(1)).toBe("Rough");
  });
});

describe("counting", () => {
  it("counts words the way a person would", () => {
    expect(wordCount("  three  little   words ")).toBe(3);
    expect(wordCount("   ")).toBe(0);
  });

  it("counts days written inside the window only", () => {
    const written = ["2026-08-21", "2026-08-20", "2026-07-01"];
    expect(daysWritten(written, "2026-08-21", 7)).toBe(2);
    expect(daysWritten(written, "2026-08-21", 30)).toBe(2);
    expect(daysWritten(written, "2026-08-21", 90)).toBe(3);
  });
});

describe("previews in the earlier list", () => {
  it("leaves a short entry alone", () => {
    expect(previewOf("A short day.")).toBe("A short day.");
  });

  it("flattens line breaks so a preview stays one line", () => {
    expect(previewOf("one\n\ntwo")).toBe("one two");
  });

  it("cuts on a word boundary rather than mid-word", () => {
    const body = `${"word ".repeat(60)}end`;
    const preview = previewOf(body);
    expect(preview.length).toBeLessThanOrEqual(PREVIEW_CHARS + 3);
    expect(preview.endsWith("...")).toBe(true);
    expect(preview).not.toMatch(/wo\.\.\.$/);
  });

  it("still cuts something with no spaces in it at all", () => {
    const preview = previewOf("a".repeat(400));
    expect(preview.length).toBeLessThanOrEqual(PREVIEW_CHARS + 3);
  });
});
