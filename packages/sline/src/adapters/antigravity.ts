import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadConfig, type SlineConfig } from '@sline/core';
import { registerTrustedHook } from './trusted-hooks.js';

export interface AntigravitySyncOptions {
  config?: SlineConfig;
  workspaceDir?: string;
  hookPath?: string;
  homeDir?: string;
  dryRun?: boolean;
}

export interface AntigravitySyncResult {
  cliGlobalPath: string;
  userGlobalPath: string;
  workspacePath?: string;
  hookPath: string;
  activeWidgets: string[];
  language: string;
}

/**
 * Strips UTF-8 BOM if present.
 */
function stripBom(content: string): string {
  if (content.charCodeAt(0) === 0xFEFF) {
    return content.slice(1);
  }
  return content;
}

/**
 * Safely reads JSON file, stripping BOM.
 */
function readJsonSafe(filePath: string): Record<string, any> {
  if (!fs.existsSync(filePath)) return {};
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(stripBom(raw));
  } catch {
    return {};
  }
}

/**
 * Writes JSON file atomically.
 */
function writeJsonAtomic(filePath: string, data: Record<string, any>): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const content = JSON.stringify(data, null, 2) + '\n';
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

/**
 * Resolves standard Antigravity hook directory.
 */
export function getAntigravityHooksDir(homeDir?: string): string {
  const baseHome = homeDir || process.env.SLINE_HOME_DIR || os.homedir();
  return path.join(baseHome, '.gemini', 'antigravity-cli', 'hooks');
}

/**
 * Resolves source hook file paths across development, build, and installed locations.
 */
function resolveSourceHookFile(filename: string, explicitSourceDir?: string): string | null {
  if (explicitSourceDir) {
    const candidate = path.join(explicitSourceDir, filename);
    if (fs.existsSync(candidate)) return candidate;
  }

  try {
    const currentFile = fileURLToPath(import.meta.url);
    const currentDir = path.dirname(currentFile);
    const candidateDirs = [
      currentDir,
      path.resolve(currentDir, 'dist'),
      path.resolve(currentDir, '..'),
      path.resolve(currentDir, '..', 'dist'),
      path.resolve(currentDir, '..', '..', 'dist'),
      path.resolve(currentDir, '..', '..', '..', 'dist'),
      path.resolve(process.cwd(), 'packages', 'sline', 'dist'),
      path.resolve(process.cwd(), 'dist')
    ];

    for (const dir of candidateDirs) {
      const candidate = path.join(dir, filename);
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  } catch {}

  return null;
}

/**
 * Deploys standalone fast hook scripts to Antigravity hooks directory.
 */
export function deployHookFiles(options: { sourceDir?: string; targetDir?: string; homeDir?: string } = {}): {
  renderHookPath: string;
  quotaHookPath: string;
} {
  const targetDir = options.targetDir || getAntigravityHooksDir(options.homeDir);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const renderHookPath = path.join(targetDir, 'sline-render.mjs');
  const quotaHookPath = path.join(targetDir, 'fetch-local-quota.mjs');

  const sourceRender = resolveSourceHookFile('sline-render.mjs', options.sourceDir);
  const sourceQuota = resolveSourceHookFile('fetch-local-quota.mjs', options.sourceDir);

  if (sourceRender) {
    fs.copyFileSync(sourceRender, renderHookPath);
  } else if (!fs.existsSync(renderHookPath)) {
    // Fallback stub if source bundle not yet built
    fs.writeFileSync(renderHookPath, '// sline standalone render hook\nprocess.exit(0);\n', 'utf8');
  }

  if (sourceQuota) {
    fs.copyFileSync(sourceQuota, quotaHookPath);
  } else if (!fs.existsSync(quotaHookPath)) {
    fs.writeFileSync(quotaHookPath, '// sline quota scraper hook\n', 'utf8');
  }

  return { renderHookPath, quotaHookPath };
}

/**
 * Synchronizes sline configuration into 3-tier Antigravity settings.json files.
 */
export function syncAntigravitySettings(options: AntigravitySyncOptions = {}): AntigravitySyncResult {
  const homeDir = options.homeDir || process.env.SLINE_HOME_DIR || os.homedir();
  const config = options.config || loadConfig();

  // Deploy hook files to ensure scripts are always up-to-date
  const { renderHookPath } = deployHookFiles({ homeDir });
  const hookPath = options.hookPath || renderHookPath;
  const hookCommand = `node ${hookPath}`;

  const activeWidgets = (config.widgets || [])
    .filter(w => w.enabled)
    .map(w => w.id);

  const lang = config.language || 'en';

  const updateSettingsObject = (existing: Record<string, any>): Record<string, any> => {
    const updated = { ...existing };
    updated.statusLine = {
      ...(updated.statusLine || {}),
      enabled: true,
      type: 'command',
      command: hookCommand
    };
    updated.ui = {
      ...(updated.ui || {}),
      language: lang,
      footer: {
        ...(updated.ui?.footer || {}),
        items: activeWidgets
      }
    };
    return updated;
  };

  // Tier 1: CLI Global (~/.gemini/antigravity-cli/settings.json)
  const cliGlobalPath = path.join(homeDir, '.gemini', 'antigravity-cli', 'settings.json');
  if (!options.dryRun) {
    const existingCli = readJsonSafe(cliGlobalPath);
    writeJsonAtomic(cliGlobalPath, updateSettingsObject(existingCli));
  }

  // Tier 2: User Global (~/.gemini/settings.json)
  const userGlobalPath = path.join(homeDir, '.gemini', 'settings.json');
  if (!options.dryRun) {
    const existingUser = readJsonSafe(userGlobalPath);
    writeJsonAtomic(userGlobalPath, updateSettingsObject(existingUser));
  }

  // Tier 3: Workspace Local (<workspace>/.gemini/settings.json)
  let workspacePath: string | undefined;
  const workspaceDir = options.workspaceDir || process.env.SLINE_WORKSPACE_DIR || (!options.homeDir ? process.cwd() : undefined);

  if (workspaceDir) {
    const workspaceGeminiDir = path.join(workspaceDir, '.gemini');
    if (options.workspaceDir || fs.existsSync(workspaceGeminiDir) || fs.existsSync(path.join(workspaceDir, '.git'))) {
      workspacePath = path.join(workspaceGeminiDir, 'settings.json');
      if (!options.dryRun) {
        const existingWs = readJsonSafe(workspacePath);
        writeJsonAtomic(workspacePath, updateSettingsObject(existingWs));
      }
    }
  }

  // Automatically register trusted hook
  if (!options.dryRun) {
    registerTrustedHook({ homeDir, hookPath, workspaceDir });
  }

  return {
    cliGlobalPath,
    userGlobalPath,
    workspacePath,
    hookPath,
    activeWidgets,
    language: lang
  };
}
