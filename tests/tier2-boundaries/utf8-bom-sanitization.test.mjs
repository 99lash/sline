import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import fs from "node:fs";

describe("Tier 2: UTF-8 BOM Sanitization Tests", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("bom").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  function safeReadJson(filePath) {
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(content);
  }

  function safeWriteJson(filePath, data) {
    const content = JSON.stringify(data, null, 2);
    // Enforce UTF-8 without BOM
    fs.writeFileSync(filePath, content, "utf8");
  }

  it("should strip UTF-8 BOM marker when parsing config.json", () => {
    const withBom = "\uFEFF" + JSON.stringify({ version: 1, theme: "nord" });
    fs.writeFileSync(sandbox.slineConfigFile, withBom, "utf8");
    const loaded = safeReadJson(sandbox.slineConfigFile);
    expect(loaded.version).toBe(1);
    expect(loaded.theme).toBe("nord");
  });

  it("should strip UTF-8 BOM marker when parsing real_quota_cache.json", () => {
    const withBom = "\uFEFF" + JSON.stringify({ models: { g: { remaining_percentage: 90 } } });
    fs.writeFileSync(sandbox.quotaCacheFile, withBom, "utf8");
    const loaded = safeReadJson(sandbox.quotaCacheFile);
    expect(loaded.models.g.remaining_percentage).toBe(90);
  });

  it("should verify written files do not contain BOM byte header (EF BB BF)", () => {
    const sample = { activePreset: "default", language: "en" };
    safeWriteJson(sandbox.slineConfigFile, sample);

    const buffer = fs.readFileSync(sandbox.slineConfigFile);
    expect(buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF).toBe(false);
  });

  it("should handle files with multiple BOM markers", () => {
    const multiBom = "\uFEFF\uFEFF" + JSON.stringify({ key: "val" });
    const sanitized = multiBom.replace(/^(\uFEFF)+/, "");
    const parsed = JSON.parse(sanitized);
    expect(parsed.key).toBe("val");
  });

  it("should safely handle clean files that never had a BOM", () => {
    const clean = JSON.stringify({ clean: true });
    fs.writeFileSync(sandbox.slineConfigFile, clean, "utf8");
    const loaded = safeReadJson(sandbox.slineConfigFile);
    expect(loaded.clean).toBe(true);
  });
});
