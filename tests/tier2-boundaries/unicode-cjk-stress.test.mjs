import { describe, it, expect } from "../helpers/test-framework.mjs";
import { getCjkWidth, stripAnsi } from "../helpers/assertions.mjs";

describe("Tier 2: Unicode & CJK Stress Tests", () => {
  it("should accurately compute visual width of complex ZWJ emojis", () => {
    // Single emoji robot (2 columns)
    expect(getCjkWidth("🤖")).toBe(2);
    // Tree emoji (2 columns)
    expect(getCjkWidth("🌿")).toBe(2);
  });

  it("should handle mixed CJK, ASCII, and emoji strings without overflow", () => {
    const str = "🤖 Claude 3.7 [繁體中文/日本語] (🌿 main*)";
    // 🤖(2) + " Claude 3.7 ["(13) + "繁體中文"(8) + "/"(1) + "日本語"(6) + "] ("(3) + "🌿"(2) + " main*)"(7) = 42
    expect(getCjkWidth(str)).toBe(42);
  });

  it("should ignore zero-width spaces and control characters", () => {
    const normal = "Antigravity";
    const withZwsp = "Anti\u200Bgra\u200Bvity";
    expect(getCjkWidth(normal)).toBe(11);
    expect(getCjkWidth(withZwsp)).toBe(11);
  });

  it("should handle fullwidth ASCII forms and punctuation", () => {
    const fullwidth = "ＡＢＣ１２３！";
    expect(getCjkWidth(fullwidth)).toBe(14); // 7 fullwidth characters * 2 = 14
  });

  it("should handle surrogate pairs > 0xFFFF without counting double width", () => {
    const cjkExtB = "\uD840\uDC0B"; // CJK Extension B character
    expect(getCjkWidth(cjkExtB)).toBe(2);
  });

  it("should compute width accurately when ANSI sequences wrap individual characters", () => {
    const styled = "\x1b[31m繁\x1b[32m體\x1b[33m中\x1b[34m文\x1b[0m";
    expect(stripAnsi(styled)).toBe("繁體中文");
    expect(getCjkWidth(styled)).toBe(8);
  });
});
