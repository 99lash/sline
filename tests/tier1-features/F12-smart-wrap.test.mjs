import { describe, it, expect } from "../helpers/test-framework.mjs";
import { getCjkWidth } from "../helpers/assertions.mjs";

describe("F12: Smart Multiline Wrap", () => {
  function smartWrap(badges, maxWidth = 80, separator = " ") {
    const lines = [];
    let currentLine = [];
    let currentWidth = 0;
    const sepWidth = getCjkWidth(separator);

    for (const badge of badges) {
      const badgeWidth = getCjkWidth(badge);
      if (currentLine.length === 0) {
        currentLine.push(badge);
        currentWidth = badgeWidth;
      } else if (currentWidth + sepWidth + badgeWidth <= maxWidth) {
        currentLine.push(badge);
        currentWidth += sepWidth + badgeWidth;
      } else {
        lines.push(currentLine.join(separator));
        currentLine = [badge];
        currentWidth = badgeWidth;
      }
    }
    if (currentLine.length > 0) {
      lines.push(currentLine.join(separator));
    }
    return lines;
  }

  it("should keep all badges on single line when width is sufficient", () => {
    const badges = ["[ 🤖 Claude ]", "[ 🟢 86% ]", "[ 🌿 main ]"];
    const lines = smartWrap(badges, 80);
    expect(lines.length).toBe(1);
    expect(lines[0]).toContain("Claude");
    expect(lines[0]).toContain("main");
  });

  it("should wrap badges cleanly onto next line when terminal width is exceeded", () => {
    const badges = [
      "[ 🤖 Claude 3.7 Sonnet ]",
      "[ 🟢 Quota: 86% (2h 15m) ]",
      "[ 🌿 feature/very-long-branch-name ]",
      "[ 🧠 Memory: 256MB ]",
      "[ 📦 12 Artifacts ]"
    ];
    const lines = smartWrap(badges, 50);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(getCjkWidth(line)).toBeLessThanOrEqual(50);
    }
  });

  it("should preserve badge boundaries without splitting text mid-badge", () => {
    const badges = ["[ 🤖 Model ]", "[ 繁體中文徽章測試 ]", "[ 🌿 main ]"];
    const lines = smartWrap(badges, 20);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.some(l => l.includes("[ 繁體中文徽章測試 ]"))).toBeTruthy();
  });

  it("should handle single oversized badges exceeding terminal width gracefully", () => {
    const oversizedBadge = "[ 🌿 feature/extremely-long-branch-name-exceeding-any-reasonable-terminal-width-limit ]";
    const lines = smartWrap([oversizedBadge], 40);
    expect(lines.length).toBe(1);
    expect(lines[0]).toBe(oversizedBadge);
  });

  it("should handle empty badges array without error", () => {
    const lines = smartWrap([], 80);
    expect(lines.length).toBe(0);
  });
});
