import { describe, it, expect } from "../helpers/test-framework.mjs";
import { mockAntigravityPayload, mockClaudePayload } from "../helpers/fixtures.mjs";
import { getCjkWidth, stripAnsi } from "../helpers/assertions.mjs";

describe("Tier 4 Workload 5: High-Frequency Prompt Rendering Stress Test", () => {
  it("should execute 100 rapid sequential prompt cycles with 0 errors and < 15ms latency", () => {
    const initialRss = process.memoryUsage().rss;

    for (let turn = 1; turn <= 100; turn++) {
      const start = performance.now();
      const payload = turn % 2 === 0 ? mockAntigravityPayload : mockClaudePayload;
      const jsonStr = JSON.stringify(payload);
      const meta = JSON.parse(jsonStr);

      const statusline = `[ 🤖 ${meta.model.display_name} ]  [ 🌿 ${meta.vcs.branch} ]  [ 🧠 ${meta.agent_state} ]`;
      const visualWidth = getCjkWidth(statusline);
      const clean = stripAnsi(statusline);

      const elapsed = performance.now() - start;

      expect(visualWidth).toBeGreaterThan(0);
      expect(clean.length).toBeGreaterThan(0);
      expect(elapsed).toBeLessThan(15);
    }

    const finalRss = process.memoryUsage().rss;
    const rssDeltaMb = (finalRss - initialRss) / (1024 * 1024);
    // Ensure no severe memory leak across 100 iterations (delta < 20MB)
    expect(rssDeltaMb).toBeLessThan(20);
  });
});
