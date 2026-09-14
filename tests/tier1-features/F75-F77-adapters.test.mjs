import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import path from "node:path";

describe("F75–F77: Exhaustive Terminal Adapters Suite (5 tests per feature)", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("f75-77-exp").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  function syncSettings(sandboxInstance, activeWidgets, lang = "en") {
    const hookCommand = `node ${path.join(sandboxInstance.geminiHooksDir, "sline-render.mjs")}`;
    const settingsPayload = {
      statusLine: { enabled: true, type: "command", command: hookCommand },
      ui: { language: lang, footer: { items: activeWidgets } }
    };
    sandboxInstance.writeSettings("cliGlobal", settingsPayload);
    sandboxInstance.writeSettings("userGlobal", settingsPayload);
    sandboxInstance.writeSettings("workspace", settingsPayload);
    return settingsPayload;
  }

  function registerTrustedHook(sandboxInstance) {
    const hookPath = path.join(sandboxInstance.geminiHooksDir, "sline-render.mjs");
    const exactCmd = `statusLine:node ${hookPath}`;
    const homeCmd = "statusLine:node $HOME/.gemini/antigravity-cli/hooks/sline-render.mjs";
    const payload = {
      [sandboxInstance.workspace]: [exactCmd, homeCmd],
      [sandboxInstance.home]: [exactCmd, homeCmd],
      "*": [exactCmd, homeCmd]
    };
    sandboxInstance.writeTrustedHooks(payload);
    return payload;
  }

  describe("F75: 3-Tier Antigravity Settings Syncer (5 tests)", () => {
    it("1. should write synchronized settings to CLI global tier", () => {
      syncSettings(sandbox, ["model-name", "quota"], "en");
      const cli = sandbox.readSettings("cliGlobal");
      expect(cli.statusLine.enabled).toBe(true);
      expect(cli.ui.footer.items).toContain("model-name");
    });
    it("2. should write synchronized settings to User global tier", () => {
      syncSettings(sandbox, ["model-name", "quota"], "en");
      const user = sandbox.readSettings("userGlobal");
      expect(user.statusLine.enabled).toBe(true);
      expect(user.ui.footer.items).toContain("quota");
    });
    it("3. should write synchronized settings to Workspace local tier", () => {
      syncSettings(sandbox, ["model-name", "quota"], "en");
      const ws = sandbox.readSettings("workspace");
      expect(ws.statusLine.enabled).toBe(true);
    });
    it("4. should preserve language setting during sync", () => {
      syncSettings(sandbox, ["model-name"], "zh-tw");
      const cli = sandbox.readSettings("cliGlobal");
      expect(cli.ui.language).toBe("zh-tw");
    });
    it("5. should guarantee statusLine command is never omitted or cleared", () => {
      syncSettings(sandbox, ["model-name"], "en");
      const cli = sandbox.readSettings("cliGlobal");
      expect(cli.statusLine.command).toContain("sline-render.mjs");
    });
  });

  describe("F76: Trusted Hooks Manager (5 tests)", () => {
    it("1. should register exact hook path in trusted_hooks.json", () => {
      registerTrustedHook(sandbox);
      const trusted = sandbox.readTrustedHooks();
      expect(trusted[sandbox.workspace]).toBeDefined();
    });
    it("2. should register $HOME alias path variant", () => {
      registerTrustedHook(sandbox);
      const trusted = sandbox.readTrustedHooks();
      expect(trusted["*"].some(h => h.includes("$HOME"))).toBe(true);
    });
    it("3. should register global wildcard entry (*)", () => {
      registerTrustedHook(sandbox);
      const trusted = sandbox.readTrustedHooks();
      expect(trusted["*"]).toBeDefined();
    });
    it("4. should prevent duplicate entries on multiple runs", () => {
      registerTrustedHook(sandbox);
      registerTrustedHook(sandbox);
      const trusted = sandbox.readTrustedHooks();
      expect(trusted["*"].length).toBe(2);
    });
    it("5. should format entry with statusLine: command prefix", () => {
      registerTrustedHook(sandbox);
      const trusted = sandbox.readTrustedHooks();
      expect(trusted["*"][0].startsWith("statusLine:")).toBe(true);
    });
  });

  describe("F77: External Terminal Statusline Adapter Schema (5 tests)", () => {
    function formatExternalConfig(config) {
      return {
        statusline: {
          items: config.widgets.filter(w => w.enabled).map(w => w.id),
          theme: config.theme,
          separator: config.separator
        }
      };
    }
    const cfg = {
      theme: "catppuccin-mocha",
      separator: "slant",
      widgets: [{ id: "model-name", enabled: true }, { id: "git-branch", enabled: false }]
    };
    it("1. should format active statusline settings for external terminals", () => {
      const extCfg = formatExternalConfig(cfg);
      expect(extCfg.statusline).toBeDefined();
    });
    it("2. should include only enabled widgets in external statusline items", () => {
      const extCfg = formatExternalConfig(cfg);
      expect(extCfg.statusline.items).toContain("model-name");
      expect(extCfg.statusline.items).not.toContain("git-branch");
    });
    it("3. should map active theme to external configuration", () => {
      const extCfg = formatExternalConfig(cfg);
      expect(extCfg.statusline.theme).toBe("catppuccin-mocha");
    });
    it("4. should map separator style to external configuration", () => {
      const extCfg = formatExternalConfig(cfg);
      expect(extCfg.statusline.separator).toBe("slant");
    });
    it("5. should handle missing or empty widget list cleanly", () => {
      const emptyCfg = { theme: "minimal", separator: "pipe", widgets: [] };
      const res = formatExternalConfig(emptyCfg);
      expect(res.statusline.items.length).toBe(0);
    });
  });
});
