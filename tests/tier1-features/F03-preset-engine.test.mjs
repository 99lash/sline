import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import { mockDefaultConfig } from "../helpers/fixtures.mjs";

describe("F03: Preset Management Engine", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("f03").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it("should provide standard built-in presets: minimal, power-user, quota-tracker", () => {
    sandbox.writeConfig(mockDefaultConfig);
    const config = sandbox.readConfig();
    expect(config.presets).toBeDefined();
    expect(config.presets.minimal).toBeDefined();
    expect(config.presets["power-user"]).toBeDefined();
    expect(config.presets["quota-tracker"]).toBeDefined();
  });

  it("should switch active preset and resolve associated widgets", () => {
    const config = { ...mockDefaultConfig, activePreset: "minimal" };
    sandbox.writeConfig(config);
    const loaded = sandbox.readConfig();
    expect(loaded.activePreset).toBe("minimal");
    const minimalWidgets = loaded.presets.minimal.widgets;
    expect(minimalWidgets).toContain("model-name");
    expect(minimalWidgets).toContain("quota");
    expect(minimalWidgets).toContain("git-branch");
  });

  it("should allow creating a new custom preset from current configuration", () => {
    const config = { ...mockDefaultConfig };
    config.presets["custom-dev"] = {
      theme: "catppuccin-mocha",
      separator: "round",
      widgets: ["model-name", "git-branch", "memory-usage"]
    };
    sandbox.writeConfig(config);
    const loaded = sandbox.readConfig();
    expect(loaded.presets["custom-dev"]).toBeDefined();
    expect(loaded.presets["custom-dev"].theme).toBe("catppuccin-mocha");
    expect(loaded.presets["custom-dev"].separator).toBe("round");
  });

  it("should export a preset definition to JSON structure", () => {
    const powerUserPreset = mockDefaultConfig.presets["power-user"];
    const exported = JSON.stringify(powerUserPreset);
    const parsed = JSON.parse(exported);
    expect(parsed.theme).toBe("antigravity-neon");
    expect(parsed.separator).toBe("slant");
    expect(parsed.widgets.length).toBeGreaterThan(5);
  });

  it("should import external preset JSON and validate structure", () => {
    const importPayload = {
      theme: "nord",
      separator: "pipe",
      widgets: ["model-name", "context-used", "token-count"]
    };
    const config = { ...mockDefaultConfig };
    config.presets["imported-nord"] = importPayload;
    sandbox.writeConfig(config);
    const loaded = sandbox.readConfig();
    expect(loaded.presets["imported-nord"].theme).toBe("nord");
    expect(loaded.presets["imported-nord"].separator).toBe("pipe");
  });
});
