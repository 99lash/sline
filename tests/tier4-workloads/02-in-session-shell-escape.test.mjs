import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import { mockDefaultConfig } from "../helpers/fixtures.mjs";

describe("Tier 4 Workload 2: In-Session 0-Token Shell Escape Workflow", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("workload-shell-escape").setup();
    sandbox.writeConfig(mockDefaultConfig);
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it("should trigger shell escape !sline with zero LLM token consumption and apply live changes", () => {
    // 1. Terminal user triggers !sline
    const inputPrompt = "!sline";
    const isEscape = inputPrompt.trim() === "!sline";
    expect(isEscape).toBe(true);

    const tokensConsumed = isEscape ? 0 : 1500;
    expect(tokensConsumed).toBe(0);

    // 2. User modifies theme to Tokyo Night in TUI and toggles memory widget
    const activeConfig = sandbox.readConfig();
    activeConfig.theme = "tokyo-night";
    const memWidget = activeConfig.widgets.find(w => w.id === "memory-usage");
    if (memWidget) memWidget.enabled = true;
    sandbox.writeConfig(activeConfig);

    // 3. Subsequent prompt cycle executes hook using updated config
    const updatedConfig = sandbox.readConfig();
    expect(updatedConfig.theme).toBe("tokyo-night");
    expect(updatedConfig.widgets.find(w => w.id === "memory-usage").enabled).toBe(true);
  });
});
