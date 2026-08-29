import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import { mockDefaultConfig } from "../helpers/fixtures.mjs";
import { validateConfigSchema } from "../helpers/assertions.mjs";

describe("F02: Config Schema & Validation", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("f02").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it("should validate a complete Version 1 configuration", () => {
    sandbox.writeConfig(mockDefaultConfig);
    const loaded = sandbox.readConfig();
    expect(validateConfigSchema(loaded)).toBeTruthy();
    expect(loaded.version).toBe(1);
    expect(loaded.activePreset).toBe("default");
  });

  it("should reject configurations with unsupported language codes", () => {
    const invalidConfig = { ...mockDefaultConfig, language: "fr-FR" };
    expect(validateConfigSchema(invalidConfig)).toBeFalsy();
  });

  it("should reject configurations with invalid separator types", () => {
    const invalidConfig = { ...mockDefaultConfig, separator: "zigzag" };
    expect(validateConfigSchema(invalidConfig)).toBeFalsy();
  });

  it("should reject configurations with invalid wrapping modes", () => {
    const invalidConfig = {
      ...mockDefaultConfig,
      wrapping: { mode: "overflow", fallbackWidth: 80 }
    };
    expect(validateConfigSchema(invalidConfig)).toBeFalsy();
  });

  it("should validate widget configuration objects with custom command properties", () => {
    const customConfig = {
      ...mockDefaultConfig,
      widgets: [
        { id: "model-name", enabled: true },
        {
          id: "custom-node-v",
          enabled: true,
          type: "command",
          command: "node -v",
          label: "Node",
          color: "#5cdb6d"
        }
      ]
    };
    expect(validateConfigSchema(customConfig)).toBeTruthy();
    expect(customConfig.widgets[1].type).toBe("command");
    expect(customConfig.widgets[1].command).toBe("node -v");
  });
});
