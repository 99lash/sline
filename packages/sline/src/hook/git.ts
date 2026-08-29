import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { GitInfo } from '@sline/core';

export interface MemoizedGitEntry {
  timestamp: number;
  branch: string;
  dirty: boolean;
  vcsType: string;
}

const gitCache = new Map<string, MemoizedGitEntry>();
export const MEMOIZATION_TTL_MS = 1000;

/**
 * Clears the in-memory git status memoization cache.
 */
export function clearGitCache(): void {
  gitCache.clear();
}

/**
 * Executes a shell command synchronously with a strict 1000ms timeout.
 */
function runCmd(cmd: string, cwd: string): string {
  try {
    const stdout = execSync(cmd, {
      cwd,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 1000,
      stdio: ['ignore', 'pipe', 'ignore']
    });
    return (stdout || '').trim();
  } catch {
    return '';
  }
}

/**
 * Resolves git binary executable path across Unix and Windows.
 */
export function resolveGitBin(): string {
  if (process.platform === 'win32') {
    const candidates = [
      'git',
      'C:\\Program Files\\Git\\cmd\\git.exe',
      'C:\\Program Files (x86)\\Git\\cmd\\git.exe',
      'C:\\Program Files\\Git\\bin\\git.exe',
      path.join(process.env.USERPROFILE || os.homedir(), 'AppData', 'Local', 'Programs', 'Git', 'cmd', 'git.exe'),
      path.join(process.env.USERPROFILE || os.homedir(), 'scoop', 'apps', 'git', 'current', 'cmd', 'git.exe')
    ];
    for (const bin of candidates) {
      if (bin === 'git' || fs.existsSync(bin)) return bin;
    }
    return 'git';
  } else {
    const candidates = ['git', '/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git'];
    for (const bin of candidates) {
      if (bin === 'git' || fs.existsSync(bin)) return bin;
    }
    return 'git';
  }
}

/**
 * Parses branch name or detached HEAD from git stdout.
 */
export function parseGitBranch(output: string): string {
  const trimmed = output.trim();
  if (trimmed.startsWith('HEAD detached at ')) {
    return trimmed.replace(/^HEAD detached at\s+/, '').trim();
  }
  if (trimmed.startsWith('HEAD detached from ')) {
    return trimmed.replace(/^HEAD detached from\s+/, '').trim();
  }
  return trimmed;
}

/**
 * Fast filesystem check to verify if directory is inside a Git working tree.
 */
function hasGitRoot(startDir: string): boolean {
  let current = startDir;
  while (true) {
    try {
      if (fs.existsSync(path.join(current, '.git'))) return true;
    } catch {
      return false;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return false;
}

/**
 * Retrieves memoized Git branch and dirty status.
 */
export function getGitStatus(cwd?: string, lang: string = 'en', now: number = Date.now()): GitInfo {
  const dir = path.resolve(cwd || process.cwd());
  const cached = gitCache.get(dir);

  if (cached && (now - cached.timestamp) < MEMOIZATION_TTL_MS) {
    return {
      branch: cached.branch,
      dirty: cached.dirty,
      isDirty: cached.dirty,
      vcsType: cached.vcsType
    };
  }

  const fallbackNoVc = lang === 'zh-tw' ? '無版本控制' : (lang === 'ja' ? 'バージョン管理なし' : 'No VC');

  // Fast check: If not inside a git repository, avoid spawning child processes
  if (!hasGitRoot(dir)) {
    gitCache.set(dir, {
      timestamp: now,
      branch: fallbackNoVc,
      dirty: false,
      vcsType: 'none'
    });
    return {
      branch: fallbackNoVc,
      dirty: false,
      isDirty: false,
      vcsType: 'none'
    };
  }

  const gitBin = resolveGitBin();
  let branch = '';
  let dirty = false;
  let isGit = false;

  try {
    let out = runCmd(`"${gitBin}" branch --show-current`, dir);
    if (!out) {
      out = runCmd(`"${gitBin}" rev-parse --abbrev-ref HEAD`, dir);
    }

    if (out) {
      isGit = true;
      branch = parseGitBranch(out);
      if (branch === 'HEAD') {
        const shortHash = runCmd(`"${gitBin}" rev-parse --short HEAD`, dir);
        if (shortHash) branch = shortHash;
      }
    }

    if (isGit) {
      const statusOut = runCmd(`"${gitBin}" status --porcelain`, dir);
      dirty = statusOut.length > 0;
    }
  } catch {}

  const resultBranch = isGit && branch ? branch : fallbackNoVc;
  const vcsType = isGit ? 'git' : 'none';

  gitCache.set(dir, {
    timestamp: now,
    branch: resultBranch,
    dirty,
    vcsType
  });

  return {
    branch: resultBranch,
    dirty,
    isDirty: dirty,
    vcsType
  };
}
