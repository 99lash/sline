import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { getAntigravityHooksDir } from './antigravity.js';

export interface TrustedHookOptions {
  hookPath?: string;
  workspaceDir?: string;
  homeDir?: string;
  dryRun?: boolean;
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
 * Safely reads trusted_hooks.json.
 */
function readTrustedHooksSafe(filePath: string): Record<string, string[]> {
  if (!fs.existsSync(filePath)) return {};
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(stripBom(raw));
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed;
    }
    return {};
  } catch {
    return {};
  }
}

/**
 * Writes trusted_hooks.json atomically.
 */
function writeTrustedHooksAtomic(filePath: string, data: Record<string, string[]>): void {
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
 * Normalizes command paths and aliases for trusted_hooks.json registration.
 */
export function generateTrustedHookCommands(hookPath: string): string[] {
  const normalizedPath = hookPath.replace(/\\/g, '/');
  const exactCmd = `statusLine:node ${normalizedPath}`;
  const homeAliasCmd = 'statusLine:node $HOME/.gemini/antigravity-cli/hooks/sline-render.mjs';
  const winAliasCmd = 'statusLine:node %USERPROFILE%\\.gemini\\antigravity-cli\\hooks\\sline-render.mjs';

  const commands = [exactCmd, homeAliasCmd];
  if (process.platform === 'win32') {
    commands.push(winAliasCmd);
  }
  return Array.from(new Set(commands));
}

/**
 * Registers statusline hook in ~/.gemini/trusted_hooks.json across workspace, home, and wildcard keys.
 */
export function registerTrustedHook(options: TrustedHookOptions = {}): {
  trustedHooksPath: string;
  registeredCommands: string[];
  keys: string[];
} {
  const homeDir = options.homeDir || process.env.SLINE_HOME_DIR || os.homedir();
  const hookPath = options.hookPath || path.join(getAntigravityHooksDir(homeDir), 'sline-render.mjs');
  const workspaceDir = options.workspaceDir || process.env.SLINE_WORKSPACE_DIR || (!options.homeDir ? process.cwd() : undefined);
  const trustedHooksPath = path.join(homeDir, '.gemini', 'trusted_hooks.json');

  const commandsToRegister = generateTrustedHookCommands(hookPath);
  const existing = readTrustedHooksSafe(trustedHooksPath);

  const targetKeys = [homeDir, '*'];
  if (workspaceDir && !targetKeys.includes(workspaceDir)) {
    targetKeys.unshift(workspaceDir);
  }

  for (const key of targetKeys) {
    const currentList = Array.isArray(existing[key]) ? [...existing[key]] : [];
    for (const cmd of commandsToRegister) {
      if (!currentList.includes(cmd)) {
        currentList.push(cmd);
      }
    }
    existing[key] = currentList;
  }

  if (!options.dryRun) {
    writeTrustedHooksAtomic(trustedHooksPath, existing);
  }

  return {
    trustedHooksPath,
    registeredCommands: commandsToRegister,
    keys: targetKeys
  };
}

/**
 * Verifies if the hook is trusted in trusted_hooks.json.
 */
export function verifyTrustedHook(options: TrustedHookOptions = {}): boolean {
  const homeDir = options.homeDir || process.env.SLINE_HOME_DIR || os.homedir();
  const hookPath = options.hookPath || path.join(getAntigravityHooksDir(homeDir), 'sline-render.mjs');
  const workspaceDir = options.workspaceDir || process.env.SLINE_WORKSPACE_DIR || (!options.homeDir ? process.cwd() : undefined);
  const trustedHooksPath = path.join(homeDir, '.gemini', 'trusted_hooks.json');

  if (!fs.existsSync(trustedHooksPath)) return false;

  const data = readTrustedHooksSafe(trustedHooksPath);
  const commands = generateTrustedHookCommands(hookPath);

  const checkKey = (key?: string) => {
    if (!key) return false;
    const list = data[key];
    if (!Array.isArray(list)) return false;
    return commands.some(cmd => list.includes(cmd));
  };

  return checkKey('*') || checkKey(homeDir) || checkKey(workspaceDir);
}
