import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";

export class TestSandbox {
  constructor(name = "test") {
    this.id = crypto.randomBytes(6).toString("hex");
    this.root = path.join(os.tmpdir(), `sline-sandbox-${name}-${this.id}`);
    this.home = path.join(this.root, "home");
    this.workspace = path.join(this.root, "workspace");
    
    this.slineConfigDir = path.join(this.home, ".config", "sline");
    this.slineConfigFile = path.join(this.slineConfigDir, "config.json");
    
    this.geminiDir = path.join(this.home, ".gemini");
    this.geminiCliDir = path.join(this.geminiDir, "antigravity-cli");
    this.geminiHooksDir = path.join(this.geminiCliDir, "hooks");
    this.geminiTmpDir = path.join(this.geminiDir, "tmp");
    
    this.cliSettingsFile = path.join(this.geminiCliDir, "settings.json");
    this.userSettingsFile = path.join(this.geminiDir, "settings.json");
    this.workspaceSettingsFile = path.join(this.workspace, ".gemini", "settings.json");
    this.trustedHooksFile = path.join(this.geminiDir, "trusted_hooks.json");
    this.quotaCacheFile = path.join(this.geminiTmpDir, "real_quota_cache.json");

    this._originalEnv = { ...process.env };
  }

  setup() {
    fs.mkdirSync(this.slineConfigDir, { recursive: true });
    fs.mkdirSync(this.geminiHooksDir, { recursive: true });
    fs.mkdirSync(this.geminiTmpDir, { recursive: true });
    fs.mkdirSync(path.join(this.workspace, ".gemini"), { recursive: true });

    process.env.HOME = this.home;
    process.env.USERPROFILE = this.home;
    process.env.SLINE_CONFIG_DIR = this.slineConfigDir;
    process.env.GEMINI_DIR = this.geminiDir;
    return this;
  }

  writeConfig(config) {
    fs.mkdirSync(path.dirname(this.slineConfigFile), { recursive: true });
    fs.writeFileSync(this.slineConfigFile, JSON.stringify(config, null, 2), "utf8");
  }

  readConfig() {
    if (!fs.existsSync(this.slineConfigFile)) return null;
    const content = fs.readFileSync(this.slineConfigFile, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(content);
  }

  writeQuotaCache(cache) {
    fs.mkdirSync(path.dirname(this.quotaCacheFile), { recursive: true });
    fs.writeFileSync(this.quotaCacheFile, JSON.stringify(cache, null, 2), "utf8");
  }

  readQuotaCache() {
    if (!fs.existsSync(this.quotaCacheFile)) return null;
    const content = fs.readFileSync(this.quotaCacheFile, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(content);
  }

  writeSettings(tier, settings) {
    let filePath;
    if (tier === "cliGlobal") filePath = this.cliSettingsFile;
    else if (tier === "userGlobal") filePath = this.userSettingsFile;
    else if (tier === "workspace") filePath = this.workspaceSettingsFile;
    else throw new Error(`Unknown settings tier: ${tier}`);

    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(settings, null, 2), "utf8");
  }

  readSettings(tier) {
    let filePath;
    if (tier === "cliGlobal") filePath = this.cliSettingsFile;
    else if (tier === "userGlobal") filePath = this.userSettingsFile;
    else if (tier === "workspace") filePath = this.workspaceSettingsFile;
    else throw new Error(`Unknown settings tier: ${tier}`);

    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(content);
  }

  writeTrustedHooks(trusted) {
    fs.mkdirSync(path.dirname(this.trustedHooksFile), { recursive: true });
    fs.writeFileSync(this.trustedHooksFile, JSON.stringify(trusted, null, 2), "utf8");
  }

  readTrustedHooks() {
    if (!fs.existsSync(this.trustedHooksFile)) return null;
    const content = fs.readFileSync(this.trustedHooksFile, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(content);
  }

  cleanup() {
    process.env = { ...this._originalEnv };
    try {
      if (fs.existsSync(this.root)) {
        fs.rmSync(this.root, { recursive: true, force: true });
      }
    } catch {
      // Ignore cleanup errors in tests
    }
  }
}
