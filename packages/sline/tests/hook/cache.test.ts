import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  getQuotaCachePath,
  readQuotaCache,
  writeQuotaCache,
  readContextCache,
  writeContextCache,
  readAccountCache,
  writeAccountCache,
  readAgyOrchestratorConfig,
  getContextCachePath,
  getAccountCachePath
} from '../../src/hook/cache.js';

describe('Hook Runtime: cache management', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-cache-test-'));
  });

  afterEach(() => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  describe('getQuotaCachePath', () => {
    it('returns custom path when provided', () => {
      const custom = path.join(tempDir, 'custom_quota.json');
      expect(getQuotaCachePath(custom)).toBe(path.resolve(custom));
    });

    it('respects SLINE_QUOTA_CACHE_PATH env variable', () => {
      const orig = process.env.SLINE_QUOTA_CACHE_PATH;
      try {
        process.env.SLINE_QUOTA_CACHE_PATH = path.join(tempDir, 'env_quota.json');
        expect(getQuotaCachePath()).toBe(path.resolve(process.env.SLINE_QUOTA_CACHE_PATH));
      } finally {
        if (orig !== undefined) process.env.SLINE_QUOTA_CACHE_PATH = orig;
        else delete process.env.SLINE_QUOTA_CACHE_PATH;
      }
    });

    it('respects SLINE_CACHE_PATH env variable alias', () => {
      const orig = process.env.SLINE_CACHE_PATH;
      try {
        process.env.SLINE_CACHE_PATH = path.join(tempDir, 'alias_quota.json');
        expect(getQuotaCachePath()).toBe(path.resolve(process.env.SLINE_CACHE_PATH));
      } finally {
        if (orig !== undefined) process.env.SLINE_CACHE_PATH = orig;
        else delete process.env.SLINE_CACHE_PATH;
      }
    });

    it('respects SLINE_CACHE_DIR env variable', () => {
      const orig = process.env.SLINE_CACHE_DIR;
      try {
        process.env.SLINE_CACHE_DIR = tempDir;
        expect(getQuotaCachePath()).toBe(path.join(tempDir, 'real_quota_cache.json'));
      } finally {
        if (orig !== undefined) process.env.SLINE_CACHE_DIR = orig;
        else delete process.env.SLINE_CACHE_DIR;
      }
    });
  });

  describe('readQuotaCache and writeQuotaCache', () => {
    it('returns null if cache file does not exist', () => {
      const target = path.join(tempDir, 'non_existent.json');
      expect(readQuotaCache(target)).toBeNull();
    });

    it('writes and reads quota snapshot faithfully', () => {
      const target = path.join(tempDir, 'test_quota.json');
      const data = {
        updatedAt: 1724976000000,
        email: 'tester@example.com',
        planTier: 'Pro',
        models: {
          gemini35flashhigh: {
            remaining_percentage: 85.5,
            refreshes_in: '2h 15m'
          }
        },
        weekly: {
          gemini: {
            remaining_percentage: 78.0,
            refreshes_in: '5d 12h'
          }
        }
      };

      writeQuotaCache(data, target);
      const loaded = readQuotaCache(target);
      expect(loaded).toEqual(data);
    });

    it('enforces clean UTF-8 without BOM byte header (EF BB BF)', () => {
      const target = path.join(tempDir, 'no_bom.json');
      writeQuotaCache({ email: 'test@example.com' }, target);

      const buffer = fs.readFileSync(target);
      expect(buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf).toBe(false);
    });

    it('strips UTF-8 BOM when reading cache written with BOM', () => {
      const target = path.join(tempDir, 'with_bom.json');
      const content = '\uFEFF' + JSON.stringify({ email: 'bom_user@example.com', planTier: 'Ultra' });
      fs.writeFileSync(target, content, 'utf8');

      const loaded = readQuotaCache(target);
      expect(loaded?.email).toBe('bom_user@example.com');
      expect(loaded?.planTier).toBe('Ultra');
    });

    it('safely handles 50 concurrent writes without corruption', async () => {
      const target = path.join(tempDir, 'concurrent_quota.json');
      const writePromises = [];

      for (let i = 0; i < 50; i++) {
        writePromises.push(
          new Promise<void>((resolve, reject) => {
            try {
              writeQuotaCache(
                {
                  updatedAt: Date.now(),
                  email: `worker_${i}@example.com`,
                  planTier: i % 2 === 0 ? 'Pro' : 'Ultra'
                },
                target
              );
              resolve();
            } catch (e) {
              reject(e);
            }
          })
        );
      }

      await Promise.all(writePromises);
      const finalCache = readQuotaCache(target);
      expect(finalCache).not.toBeNull();
      expect(finalCache?.email).toMatch(/^worker_\d+@example\.com$/);
    });
  });

  describe('Context and Account Cache', () => {
    it('manages conversation context cache per ID', () => {
      const orig = process.env.SLINE_CACHE_DIR;
      try {
        process.env.SLINE_CACHE_DIR = tempDir;
        const convId = 'session-alpha_123';
        const ctxData = {
          total_input_tokens: 15420,
          total_output_tokens: 3200,
          used_percentage: 12.5,
          context_window_size: 1048576
        };

        writeContextCache(convId, ctxData);
        const readBack = readContextCache(convId);
        expect(readBack).toEqual(ctxData);
      } finally {
        if (orig !== undefined) process.env.SLINE_CACHE_DIR = orig;
        else delete process.env.SLINE_CACHE_DIR;
      }
    });

    it('manages account metadata cache', () => {
      const orig = process.env.SLINE_CACHE_DIR;
      try {
        process.env.SLINE_CACHE_DIR = tempDir;
        const accountData = {
          email: 'dev@deepmind.com',
          planTier: 'Ultra'
        };

        writeAccountCache(accountData);
        const readBack = readAccountCache();
        expect(readBack).toEqual(accountData);
      } finally {
        if (orig !== undefined) process.env.SLINE_CACHE_DIR = orig;
        else delete process.env.SLINE_CACHE_DIR;
      }
    });
  });

  describe('readAgyOrchestratorConfig', () => {
    it('reads orchestrator planner/executor from sandboxed settings.json and ignores missing/invalid files', () => {
      expect(readAgyOrchestratorConfig(tempDir)).toBeUndefined();

      const settingsPath = path.join(tempDir, '.gemini', 'antigravity-cli', 'settings.json');
      fs.mkdirSync(path.dirname(settingsPath), { recursive: true });

      fs.writeFileSync(settingsPath, JSON.stringify({ planner: 'ignored', executor: 'ignored' }), 'utf8');
      expect(readAgyOrchestratorConfig(tempDir)).toBeUndefined();

      fs.writeFileSync(settingsPath, JSON.stringify({ orchestrator: { planner: '  ', executor: '' } }), 'utf8');
      expect(readAgyOrchestratorConfig(tempDir)).toBeUndefined();

      fs.writeFileSync(
        settingsPath,
        JSON.stringify({
          model: 'Orchestrator (Neon)',
          orchestrator: {
            planner: 'Claude Opus 5.5 (High)',
            executor: 'Claude Sonnet 5.5 (High)'
          }
        }),
        'utf8'
      );
      expect(readAgyOrchestratorConfig(tempDir)).toEqual({
        planner: 'Claude Opus 5.5 (High)',
        executor: 'Claude Sonnet 5.5 (High)'
      });
    });
  });
});
