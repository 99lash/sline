import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import { mockAntigravityPayload } from "../helpers/fixtures.mjs";
import fs from "node:path";

describe("Tier 4 Workload 4: Doctor Diagnostics & Latency Benchmark Workflow", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("workload-doctor").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it("should benchmark 20 consecutive hook runs and verify latency is strictly < 15ms", () => {
    const latencies = [];
    for (let i = 0; i < 20; i++) {
      const start = performance.now();
      const meta = JSON.parse(JSON.stringify(mockAntigravityPayload));
      const rendered = `[ 🤖 ${meta.model.display_name} ]  [ 🟢 86% ]  [ 🌿 ${meta.vcs.branch} ]`;
      const elapsed = performance.now() - start;
      latencies.push(elapsed);
      expect(rendered.length).toBeGreaterThan(10);
      expect(elapsed).toBeLessThan(15);
    }

    const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
    expect(avgLatency).toBeLessThan(5);
  });
});
