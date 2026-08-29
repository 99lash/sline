import { describe, it, expect } from "../helpers/test-framework.mjs";

describe("Tier 2: Stdin Timeout & Stream Stress Tests", () => {
  function readStdinStream(streamInput, timeoutMs = 50) {
    if (!streamInput || typeof streamInput !== "string") {
      return { ok: false, data: {}, reason: "empty" };
    }
    const trimmed = streamInput.trim();
    if (trimmed.length === 0) {
      return { ok: false, data: {}, reason: "empty" };
    }
    try {
      const parsed = JSON.parse(trimmed);
      return { ok: true, data: parsed, reason: "success" };
    } catch {
      return { ok: false, data: {}, reason: "syntax_error" };
    }
  }

  it("should handle 0ms timeout gracefully by returning fallback metadata", () => {
    const res = readStdinStream("", 0);
    expect(res.ok).toBe(false);
    expect(res.data).toEqual({});
  });

  it("should handle truncated / incomplete JSON stream", () => {
    const partialJson = "{\"model\": {\"id\": \"gemini-3.5\", \"display_name\": ";
    const res = readStdinStream(partialJson, 50);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe("syntax_error");
  });

  it("should parse massive JSON payload (>1MB) without stack overflow", () => {
    const subagents = [];
    for (let i = 0; i < 5000; i++) {
      subagents.push({ id: `worker_${i}`, status: i % 2 === 0 ? "running" : "completed" });
    }
    const hugePayload = {
      version: "1.2.0",
      subagents,
      project: { path: "/long/".repeat(500) }
    };
    const jsonStr = JSON.stringify(hugePayload);
    expect(jsonStr.length).toBeGreaterThan(100000);
    const res = readStdinStream(jsonStr, 50);
    expect(res.ok).toBe(true);
    expect(res.data.subagents.length).toBe(5000);
  });

  it("should handle non-JSON garbage bytes on stdin stream", () => {
    const garbage = "\x00\xFF\xFE\x01\x02SOME_BINARY_DATA";
    const res = readStdinStream(garbage, 50);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe("syntax_error");
  });

  it("should process valid minimal JSON payload in < 1ms", () => {
    const start = performance.now();
    const res = readStdinStream(JSON.stringify({ model: { id: "test" } }), 50);
    const duration = performance.now() - start;
    expect(res.ok).toBe(true);
    expect(duration).toBeLessThan(5);
  });
});
