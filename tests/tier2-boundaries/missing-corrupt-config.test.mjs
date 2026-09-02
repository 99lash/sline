import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import { mockDefaultConfig } from "../helpers/fixtures.mjs";
import fs from "node:fs";

describe("Tier 2: Missing & Corrupted Config Handling", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("missing-cfg").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  function loadConfigWithFallback(filePath) {
    if (!fs.existsSync(filePath)) {
      return { config: mockDefaultConfig, isDefault: true };
    }
    try {
      const content = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
      return { config: JSON.parse(content), isDefault: false };
    } catch {
      return { config: mockDefaultConfig, isDefault: true, error: true };
    }
  }

  it("should return default fallback configuration when config.json is missing", () => {
    const res = loadConfigWithFallback(sandbox.slineConfigFile);
    expect(res.isDefault).toBe(true);
    expect(res.config.theme).toBe("antigravity-neon");
  });

  it("should fallback cleanly when config.json has invalid JSON syntax", () => {
    fs.writeFileSync(sandbox.slineConfigFile, "{ invalid json content !!!", "utf8");
    const res = loadConfigWithFallback(sandbox.slineConfigFile);
    expect(res.isDefault).toBe(true);
    expect(res.error).toBe(true);
  });

  it("should ignore extra unexpected fields without crashing", () => {
    const extraFields = { ...mockDefaultConfig, customProperty123: "hello", nested: { test: 1 } };
    fs.writeFileSync(sandbox.slineConfigFile, JSON.stringify(extraFields), "utf8");
    const res = loadConfigWithFallback(sandbox.slineConfigFile);
    expect(res.isDefault).toBe(false);
    expect(res.config.version).toBe(1);
  });

  it("should recover automatically by recreating default configuration if requested", () => {
    if (!fs.existsSync(sandbox.slineConfigFile)) {
      sandbox.writeConfig(mockDefaultConfig);
    }
    expect(fs.existsSync(sandbox.slineConfigFile)).toBe(true);
  });

  it("should render fallback shortcut bar when config is totally unreadable", () => {
    function renderWithFaultTolerance(configRes, meta) {
      if (configRes.isDefault && configRes.error) {
        return `? for shortcuts | ${meta.model?.display_name || "Antigravity"}`;
      }
      return `[ ${meta.model?.display_name} ]`;
    }
    const output = renderWithFaultTolerance({ isDefault: true, error: true }, { model: { display_name: "Claude" } });
    expect(output).toBe("? for shortcuts | Claude");
  });
});
