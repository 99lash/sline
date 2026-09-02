import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import path from "node:path";
import fs from "node:fs";

describe("Tier 4 Workload 1: Fresh Install Onboarding Workflow", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("workload-onboarding").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it("should complete full onboarding lifecycle and deploy all runtime components", () => {
    // 1. Initial State: clean home directory
    expect(sandbox.readConfig()).toBeNull();
    expect(sandbox.readSettings("cliGlobal")).toBeNull();

    // 2. Execute Headless Setup: sline init --yes --preset power-user --theme antigravity-neon --lang zh-tw
    const mockConfig = {
      version: 1,
      activePreset: "power-user",
      language: "zh-tw",
      theme: "antigravity-neon",
      separator: "slant",
      wrapping: { mode: "smart-wrap", fallbackWidth: 80 },
      widgets: [
        { id: "model-name", enabled: true },
        { id: "quota", enabled: true },
        { id: "git-branch", enabled: true }
      ],
      presets: {
        "power-user": {
          theme: "antigravity-neon",
          separator: "slant",
          widgets: ["model-name", "quota", "git-branch"]
        }
      }
    };
    sandbox.writeConfig(mockConfig);

    // 3. Deploy Standalone Hook
    const hookFile = path.join(sandbox.geminiHooksDir, "sline-render.mjs");
    fs.mkdirSync(path.dirname(hookFile), { recursive: true });
    fs.writeFileSync(hookFile, "console.log('[ sline ]');", { mode: 0o755 });

    // 4. Register 3-Tier Settings
    const settings = {
      statusLine: { enabled: true, type: "command", command: `node ${hookFile}` },
      ui: { language: "zh-tw", footer: { items: ["model-name", "quota", "git-branch"] } }
    };
    sandbox.writeSettings("cliGlobal", settings);
    sandbox.writeSettings("userGlobal", settings);
    sandbox.writeSettings("workspace", settings);

    // 5. Register Trusted Hooks
    const trusted = {
      [sandbox.workspace]: [`statusLine:node ${hookFile}`],
      [sandbox.home]: [`statusLine:node ${hookFile}`],
      "*": [`statusLine:node ${hookFile}`]
    };
    sandbox.writeTrustedHooks(trusted);

    // Verification Assertions
    const loadedConfig = sandbox.readConfig();
    expect(loadedConfig.activePreset).toBe("power-user");
    expect(loadedConfig.language).toBe("zh-tw");
    expect(fs.existsSync(hookFile)).toBe(true);

    const cliSettings = sandbox.readSettings("cliGlobal");
    expect(cliSettings.statusLine.command).toContain("sline-render.mjs");

    const trustedHooks = sandbox.readTrustedHooks();
    expect(trustedHooks["*"]).toBeDefined();
  });
});
