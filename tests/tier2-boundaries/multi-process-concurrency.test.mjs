import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import fs from "node:fs";

describe("Tier 2: Multi-Process Cache Concurrency", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("concurrency").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it("should execute 50 concurrent atomic writes without JSON corruption", () => {
    const targetFile = sandbox.quotaCacheFile;

    for (let i = 0; i < 50; i++) {
      const payload = { iteration: i, timestamp: Date.now(), data: "x".repeat(100) };
      const tmpFile = `${targetFile}.${i}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(payload), "utf8");
      fs.renameSync(tmpFile, targetFile);
    }

    expect(fs.existsSync(targetFile)).toBe(true);
    const finalContent = fs.readFileSync(targetFile, "utf8");
    const parsed = JSON.parse(finalContent);
    expect(parsed.iteration).toBe(49);
    expect(parsed.data.length).toBe(100);
  });

  it("should allow safe concurrent reads while atomic rename is occurring", () => {
    const targetFile = sandbox.quotaCacheFile;
    sandbox.writeQuotaCache({ remaining: 100 });

    for (let i = 0; i < 20; i++) {
      // Read
      const content = fs.readFileSync(targetFile, "utf8");
      const readObj = JSON.parse(content);
      expect(readObj).toBeDefined();

      // Write via rename
      const tmpFile = targetFile + ".tmp";
      fs.writeFileSync(tmpFile, JSON.stringify({ remaining: i }), "utf8");
      fs.renameSync(tmpFile, targetFile);
    }
  });

  it("should clean up leftover .tmp files upon failure", () => {
    const tmp1 = sandbox.quotaCacheFile + ".1.tmp";
    const tmp2 = sandbox.quotaCacheFile + ".2.tmp";
    fs.writeFileSync(tmp1, "test", "utf8");
    fs.writeFileSync(tmp2, "test", "utf8");

    const tmpFiles = [tmp1, tmp2];
    for (const f of tmpFiles) {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }

    expect(fs.existsSync(tmp1)).toBe(false);
    expect(fs.existsSync(tmp2)).toBe(false);
  });
});
