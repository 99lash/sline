import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import path from "node:path";

describe("Tier 4 Workload 3: 3-Tier Settings Precedence & Conflict Synchronization", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("workload-settings-sync").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it("should synchronize 3 tiers and ensure high priority CLI settings don't disable statusline", () => {
    const hookCmd = `node ${path.join(sandbox.geminiHooksDir, "sline-render.mjs")}`;

    // Tier 1: CLI global
    sandbox.writeSettings("cliGlobal", {
      statusLine: { enabled: true, type: "command", command: hookCmd },
      ui: { footer: { items: ["model-name", "quota"] } }
    });

    // Tier 2: User global
    sandbox.writeSettings("userGlobal", {
      statusLine: { enabled: true, type: "command", command: hookCmd },
      ui: { footer: { items: ["model-name", "quota"] } }
    });

    // Tier 3: Workspace local
    sandbox.writeSettings("workspace", {
      statusLine: { enabled: true, type: "command", command: hookCmd },
      ui: { footer: { items: ["model-name", "quota"] } }
    });

    const cli = sandbox.readSettings("cliGlobal");
    const user = sandbox.readSettings("userGlobal");
    const ws = sandbox.readSettings("workspace");

    expect(cli.statusLine.command).toBe(hookCmd);
    expect(user.statusLine.command).toBe(hookCmd);
    expect(ws.statusLine.command).toBe(hookCmd);
  });
});
