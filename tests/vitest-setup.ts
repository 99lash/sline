import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Global Vitest sandbox: redirects all sline config, home/hook, workspace,
 * and cache paths into a per-worker temporary directory so automated tests
 * can never overwrite a developer's real ~/.config/sline or ~/.gemini files.
 */
const sandboxRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-vitest-sandbox-'));

process.env.SLINE_CONFIG_PATH = path.join(sandboxRoot, 'config.json');
process.env.SLINE_HOME_DIR = path.join(sandboxRoot, 'home');
process.env.SLINE_WORKSPACE_DIR = path.join(sandboxRoot, 'workspace');
process.env.SLINE_CACHE_DIR = path.join(sandboxRoot, 'cache');
delete process.env.SLINE_QUOTA_CACHE_PATH;
delete process.env.SLINE_CACHE_PATH;

let cleanedUp = false;
function cleanupSandbox() {
  if (cleanedUp) return;
  cleanedUp = true;
  try {
    fs.rmSync(sandboxRoot, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors on process exit
  }
}

process.once('exit', cleanupSandbox);
