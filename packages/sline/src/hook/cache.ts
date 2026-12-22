import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import type { QuotaCacheData, OrchestratorConfig } from '@sline/core';
import { stripBom } from './stdin.js';

export const DEFAULT_CACHE_DIR = path.join(os.homedir(), '.gemini', 'tmp');
export const DEFAULT_QUOTA_CACHE_FILE = 'real_quota_cache.json';

/**
 * Resolves quota cache file path with environment variable override support.
 */
export function getQuotaCachePath(customPath?: string): string {
  if (customPath) return path.resolve(customPath);
  if (process.env.SLINE_QUOTA_CACHE_PATH) return path.resolve(process.env.SLINE_QUOTA_CACHE_PATH);
  if (process.env.SLINE_CACHE_PATH) return path.resolve(process.env.SLINE_CACHE_PATH);
  if (process.env.SLINE_CACHE_DIR) return path.join(process.env.SLINE_CACHE_DIR, DEFAULT_QUOTA_CACHE_FILE);
  return path.join(DEFAULT_CACHE_DIR, DEFAULT_QUOTA_CACHE_FILE);
}

/**
 * Reads orchestrator { planner, executor } configuration from Antigravity CLI settings.json.
 * Respects SLINE_HOME_DIR so tests/dev remain sandboxed; swallows all errors.
 */
export function readAgyOrchestratorConfig(homeDir?: string): OrchestratorConfig | undefined {
  const baseHome = homeDir || process.env.SLINE_HOME_DIR || os.homedir();
  const settingsPath = path.join(baseHome, '.gemini', 'antigravity-cli', 'settings.json');
  try {
    if (!fs.existsSync(settingsPath)) return undefined;
    const raw = fs.readFileSync(settingsPath, 'utf8');
    const clean = stripBom(raw.trim());
    if (!clean) return undefined;
    const parsed = JSON.parse(clean);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined;
    const record = parsed as Record<string, unknown>;
    const candidate = record.orchestrator;
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return undefined;
    const orch = candidate as Record<string, unknown>;
    const planner = typeof orch.planner === 'string' && orch.planner.trim() ? orch.planner : undefined;
    const executor = typeof orch.executor === 'string' && orch.executor.trim() ? orch.executor : undefined;
    if (!planner && !executor) return undefined;
    return {
      ...(planner ? { planner } : {}),
      ...(executor ? { executor } : {})
    };
  } catch {
    return undefined;
  }
}

/**
 * Reads quota cache synchronously from disk.
 * Returns null if file is missing, empty, or unparseable.
 */
export function readQuotaCache(customPath?: string): QuotaCacheData | null {
  const target = getQuotaCachePath(customPath);
  if (!fs.existsSync(target)) return null;

  try {
    const raw = fs.readFileSync(target, 'utf8');
    const clean = stripBom(raw.trim());
    if (!clean) return null;
    const parsed = JSON.parse(clean);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Writes quota cache atomically using unique temporary file and rename.
 * Enforces UTF-8 encoding without BOM.
 */
export function writeQuotaCache(data: QuotaCacheData, customPath?: string): void {
  const target = getQuotaCachePath(customPath);
  const dir = path.dirname(target);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const json = JSON.stringify(data, null, 2) + '\n';
  const tmpFile = `${target}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;

  try {
    fs.writeFileSync(tmpFile, json, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpFile, target);
  } catch (err) {
    if (fs.existsSync(tmpFile)) {
      try {
        fs.unlinkSync(tmpFile);
      } catch {}
    }
    throw err;
  }
}

/**
 * Context cache management per conversation ID.
 */
export interface ContextCacheData {
  total_input_tokens: number;
  total_output_tokens: number;
  used_percentage: number;
  context_window_size: number;
}

export function getContextCachePath(conversationId: string): string {
  const safeId = (conversationId || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
  const baseDir = process.env.SLINE_CACHE_DIR ? process.env.SLINE_CACHE_DIR : DEFAULT_CACHE_DIR;
  return path.join(baseDir, `ctx_${safeId}.json`);
}

export function readContextCache(conversationId: string): ContextCacheData | null {
  const target = getContextCachePath(conversationId);
  if (!fs.existsSync(target)) return null;
  try {
    const raw = fs.readFileSync(target, 'utf8');
    const clean = stripBom(raw.trim());
    if (!clean) return null;
    return JSON.parse(clean);
  } catch {
    return null;
  }
}

export function writeContextCache(conversationId: string, data: ContextCacheData): void {
  const target = getContextCachePath(conversationId);
  const dir = path.dirname(target);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const tmpFile = `${target}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2) + '\n', 'utf8');
    fs.renameSync(tmpFile, target);
  } catch {
    if (fs.existsSync(tmpFile)) {
      try { fs.unlinkSync(tmpFile); } catch {}
    }
  }
}

/**
 * Account metadata cache management.
 */
export interface AccountCacheData {
  email?: string;
  planTier?: string;
}

export function getAccountCachePath(): string {
  const baseDir = process.env.SLINE_CACHE_DIR ? process.env.SLINE_CACHE_DIR : DEFAULT_CACHE_DIR;
  return path.join(baseDir, 'account_meta_cache.json');
}

export function readAccountCache(): AccountCacheData {
  const target = getAccountCachePath();
  if (!fs.existsSync(target)) return {};
  try {
    const raw = fs.readFileSync(target, 'utf8');
    const clean = stripBom(raw.trim());
    if (!clean) return {};
    return JSON.parse(clean) || {};
  } catch {
    return {};
  }
}

export function writeAccountCache(data: AccountCacheData): void {
  const target = getAccountCachePath();
  const dir = path.dirname(target);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const tmpFile = `${target}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2) + '\n', 'utf8');
    fs.renameSync(tmpFile, target);
  } catch {
    if (fs.existsSync(tmpFile)) {
      try { fs.unlinkSync(tmpFile); } catch {}
    }
  }
}
