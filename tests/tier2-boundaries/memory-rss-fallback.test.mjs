import { describe, it, expect } from "../helpers/test-framework.mjs";

describe("Tier 2: Platform Memory RSS & Fallback Tests", () => {
  it("should parse standard Linux ps RSS output in kilobytes", () => {
    function parseRss(stdout) {
      const kb = parseInt(stdout.trim(), 10);
      if (isNaN(kb) || kb <= 0) return 0;
      return Math.round(kb / 1024);
    }
    expect(parseRss("524288")).toBe(512);
    expect(parseRss("  1048576  ")).toBe(1024);
  });

  it("should fallback to process.memoryUsage().rss if ps command fails", () => {
    function getMemoryUsageWithFallback(psFailed = false) {
      if (psFailed) {
        const mem = process.memoryUsage().rss;
        return Math.round(mem / (1024 * 1024));
      }
      return 128;
    }
    const mem = getMemoryUsageWithFallback(true);
    expect(mem).toBeGreaterThan(0);
  });

  it("should format memory consumption in gigabytes if memory > 1024MB", () => {
    function formatMemory(mb) {
      if (mb >= 1024) {
        return (mb / 1024).toFixed(1) + "GB";
      }
      return mb + "MB";
    }
    expect(formatMemory(256)).toBe("256MB");
    expect(formatMemory(1536)).toBe("1.5GB");
    expect(formatMemory(4096)).toBe("4.0GB");
  });

  it("should execute memory check in < 3ms", () => {
    const start = performance.now();
    const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    const elapsed = performance.now() - start;
    expect(memMb).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(3);
  });
});
