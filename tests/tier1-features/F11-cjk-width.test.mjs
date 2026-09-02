import { describe, it, expect } from "../helpers/test-framework.mjs";
import { getCjkWidth, stripAnsi } from "../helpers/assertions.mjs";

describe("F11: CJK Width Calculator", () => {
  it("should compute width 1 for ASCII alphanumeric characters", () => {
    expect(getCjkWidth("hello world")).toBe(11);
    expect(getCjkWidth("Claude 3.7 Sonnet")).toBe(17);
    expect(getCjkWidth("git:main*")).toBe(9);
  });

  it("should compute width 2 for Traditional Chinese (zh-tw) characters", () => {
    expect(getCjkWidth("繁體中文")).toBe(8);
    expect(getCjkWidth("在等你")).toBe(6);
    expect(getCjkWidth("無版本控制")).toBe(10);
  });

  it("should compute width 2 for Japanese Kanji, Hiragana, and Katakana", () => {
    expect(getCjkWidth("日本語")).toBe(6);
    expect(getCjkWidth("こんにちは")).toBe(10);
    expect(getCjkWidth("カタカナ")).toBe(8);
  });

  it("should compute width 2 for modern Unicode emojis and pictographs", () => {
    expect(getCjkWidth("🤖")).toBe(2);
    expect(getCjkWidth("🌿")).toBe(2);
    expect(getCjkWidth("⏳")).toBe(2);
    expect(getCjkWidth("🧠")).toBe(2);
  });

  it("should accurately strip ANSI escape codes before computing visual width", () => {
    const ansiString = "\x1b[38;2;87;202;255m🤖 Claude 3.7 Sonnet\x1b[0m";
    expect(stripAnsi(ansiString)).toBe("🤖 Claude 3.7 Sonnet");
    // Emoji (2) + space (1) + "Claude 3.7 Sonnet" (17) = 20
    expect(getCjkWidth(ansiString)).toBe(20);
  });
});
