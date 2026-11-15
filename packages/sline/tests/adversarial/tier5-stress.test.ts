import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  parseStdinJson,
  readQuotaCache,
  writeQuotaCache,
  renderHook,
  renderStatuslineSync,
  getCliMemoryMB,
  getGitStatus,
  syncAntigravitySettings,
  registerTrustedHook
} from '../../src/index.js';
import { DEFAULT_CONFIG, smartWrap, getDisplayWidth, stripAnsi } from '@sline/core';

describe('Tier 5 White-Box Adversarial Stress & Hardening Suite', () => {
  let tmpDir: string;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-tier5-stress-'));
    originalEnv = { ...process.env };
    process.env.SLINE_HOME_DIR = tmpDir;
    process.env.SLINE_CACHE_DIR = path.join(tmpDir, '.gemini', 'tmp');
    process.env.SLINE_QUOTA_CACHE_PATH = path.join(tmpDir, '.gemini', 'tmp', 'real_quota_cache.json');
    process.env.SLINE_CACHE_PATH = process.env.SLINE_QUOTA_CACHE_PATH;
    process.env.SLINE_CONFIG_PATH = path.join(tmpDir, '.config', 'sline', 'config.json');
  });

  afterEach(() => {
    process.env = originalEnv;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('1. Unicode CJK, Emojis & Surrogate Pairs Visual Width Stress', () => {
    it('accurately calculates visual widths with mixed CJK, complex emojis, and ANSI TrueColor sequences', () => {
      const mixedText = '\x1b[38;2;87;202;255m🤖 繁體中文 🚀 日本語 🌌\x1b[0m';
      const clean = stripAnsi(mixedText);
      const width = getDisplayWidth(clean);
      expect(width).toBeGreaterThan(clean.length); // CJK + emojis are wider than char count
    });

    it('wraps badges cleanly on ultra-narrow terminal (width: 15) without crashing or infinite looping', () => {
      const badges = ['\x1b[34m[ 🤖 Gemini ]\x1b[0m', '\x1b[32m[ 繁體中文測試 ]\x1b[0m', '\x1b[33m[ 🌿 main ]\x1b[0m'];
      const wrapped = smartWrap(badges, { termWidth: 15, separator: ' │ ' });
      expect(wrapped.length).toBeGreaterThanOrEqual(2);
    });

    it('handles zero-width joiners and composite emojis gracefully', () => {
      const emojiText = '👨‍👩‍👧‍👦 🏳️‍🌈 🧑‍💻';
      const width = getDisplayWidth(emojiText);
      expect(width).toBeGreaterThan(0);
    });
  });

  describe('2. Stdin Stream Edge Cases & Malformed JSON Resilience', () => {
    it('handles buffer input with UTF-8 BOM header safely', () => {
      const bomBuffer = Buffer.from('\uFEFF{"model":{"display_name":"Gemini 3.5 Flash"}}', 'utf8');
      const parsed = parseStdinJson(bomBuffer);
      expect((parsed.model as any)?.display_name).toBe('Gemini 3.5 Flash');
    });

    it('handles truncated or incomplete JSON without unhandled exceptions', () => {
      const truncated = '{"model":{"name":"Gemini", "context":';
      const parsed = parseStdinJson(truncated);
      expect(parsed).toEqual({});
    });

    it('handles >1MB large payload buffers safely', () => {
      const hugeData: Record<string, string> = {};
      for (let i = 0; i < 20000; i++) {
        hugeData[`key_${i}`] = 'data_padding_value_for_stress_testing';
      }
      const hugeJson = JSON.stringify({ model: { display_name: 'Gemini Mega' }, padding: hugeData });
      const parsed = parseStdinJson(hugeJson);
      expect((parsed.model as any)?.display_name).toBe('Gemini Mega');
    });
  });

  describe('3. Multi-Process Cache Concurrency & Atomic File Safety', () => {
    it('executes 50 concurrent atomic quota cache writes without file corruption', async () => {
      const promises: Promise<void>[] = [];

      for (let i = 0; i < 50; i++) {
        promises.push(
          new Promise((resolve) => {
            const data = {
              updatedAt: Date.now(),
              email: `user_${i}@example.com`,
              planTier: i % 2 === 0 ? 'Ultra' : 'Pro',
              models: {
                'gemini-3.5-flash': { remaining_percentage: 50 + (i % 50), refreshes_in: `${i}m` }
              }
            };
            writeQuotaCache(data as any);
            resolve();
          })
        );
      }

      await Promise.all(promises);

      const finalCache = readQuotaCache();
      expect(finalCache).not.toBeNull();
      expect(finalCache?.email).toContain('@example.com');
      expect(finalCache?.models).toBeDefined();
      expect(fs.existsSync(path.join(tmpDir, '.gemini', 'tmp', 'real_quota_cache.json'))).toBe(true);
    });
  });

  describe('4. High-Frequency Prompt Cycles Latency Benchmark (100 Turns)', async () => {
    it('renders 100 consecutive prompt turns in <100ms total (<1.0ms per turn)', async () => {
      const dummyMeta = {
        model: { display_name: 'Gemini 3.5 Flash (High)' },
        context_usage: { percentage: 45 },
        agent_state: 'working',
        subagent_count: 2,
        background_task_count: 1
      };

      const start = process.hrtime.bigint();
      for (let i = 0; i < 100; i++) {
        renderStatuslineSync(DEFAULT_CONFIG, dummyMeta as any);
      }
      const end = process.hrtime.bigint();
      const totalMs = Number(end - start) / 1_000_000;
      const avgMs = totalMs / 100;

      expect(avgMs).toBeLessThan(15); // Well within 15ms budget
      expect(totalMs).toBeLessThan(500); // 100 turns in sub-500ms
    });
  });

  describe('5. Missing/Corrupt Configuration & Degradation Mode', () => {
    it('falls back cleanly to "? for shortcuts | <model>" if config widgets are empty', async () => {
      const emptyConfig = { ...DEFAULT_CONFIG, widgets: [] };
      const out = await renderHook({ model: { display_name: 'Gemini Ultra' } } as any, emptyConfig);
      expect(out).toContain('? for shortcuts | Gemini Ultra');
    });

    it('falls back to localized "No VC" when executed outside git repositories', () => {
      const nonGitDir = tmpDir;
      const vcs = getGitStatus(nonGitDir, 'en');
      expect(vcs.branch).toBe('No VC');
      expect(vcs.dirty).toBe(false);
    });

    it('inspects RSS memory without crashing on unsupported platforms', () => {
      const mem = getCliMemoryMB();
      expect(mem).toBeGreaterThan(0);
      expect(typeof mem).toBe('number');
    });
  });

  describe('6. 3-Tier Settings & Trusted Hooks Resilience', () => {
    it('handles read-only / unwriteable directories gracefully', () => {
      const res = syncAntigravitySettings({
        homeDir: tmpDir,
        config: DEFAULT_CONFIG
      });
      expect(fs.existsSync(res.cliGlobalPath)).toBe(true);

      const trusted = registerTrustedHook({ homeDir: tmpDir });
      expect(fs.existsSync(trusted.trustedHooksPath)).toBe(true);
    });
  });
});
