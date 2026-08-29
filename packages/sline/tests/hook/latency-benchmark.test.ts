import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { renderHook } from '../../src/hook/render.js';
import { writeQuotaCache } from '../../src/hook/cache.js';

describe('Hook Runtime: <15ms latency benchmark', () => {
  let tempDir: string;
  let origCachePath: string | undefined;
  let origConfigPath: string | undefined;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-bench-test-'));
    origCachePath = process.env.SLINE_QUOTA_CACHE_PATH;
    origConfigPath = process.env.SLINE_CONFIG_PATH;

    process.env.SLINE_CACHE_DIR = tempDir;
    process.env.SLINE_QUOTA_CACHE_PATH = path.join(tempDir, 'real_quota_cache.json');
    process.env.SLINE_CONFIG_PATH = path.join(tempDir, 'config.json');

    writeQuotaCache(
      {
        updatedAt: Date.now(),
        models: {
          gemini35flashhigh: { remaining_percentage: 90.0, refreshes_in: '1h 30m' }
        },
        weekly: {
          gemini: { remaining_percentage: 82.0, refreshes_in: '4d 6h' }
        }
      },
      process.env.SLINE_QUOTA_CACHE_PATH
    );
  });

  afterEach(() => {
    if (origConfigPath !== undefined) process.env.SLINE_CONFIG_PATH = origConfigPath;
    else delete process.env.SLINE_CONFIG_PATH;

    if (origCachePath !== undefined) process.env.SLINE_QUOTA_CACHE_PATH = origCachePath;
    else delete process.env.SLINE_QUOTA_CACHE_PATH;

    delete process.env.SLINE_CACHE_DIR;

    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  it('renders single turn in strictly under 15ms', async () => {
    const meta = {
      model: { id: 'gemini-3.5-flash', display_name: 'Gemini 3.5 Flash (High)' },
      conversation_id: 'bench-conv-single',
      context_window: {
        total_input_tokens: 12000,
        total_output_tokens: 1500,
        used_percentage: 18.0,
        context_window_size: 1048576
      }
    };

    // Warm-up
    await renderHook(meta);

    const start = performance.now();
    const result = await renderHook(meta);
    const duration = performance.now() - start;

    expect(result.length).toBeGreaterThan(0);
    expect(duration).toBeLessThan(15.0);
  });

  it('achieves average latency < 5ms over 20 sequential turns', async () => {
    const meta = {
      model: { id: 'gemini-3.5-flash', display_name: 'Gemini 3.5 Flash (High)' },
      conversation_id: 'bench-conv-seq',
      context_window: {
        total_input_tokens: 12000,
        total_output_tokens: 1500,
        used_percentage: 18.0,
        context_window_size: 1048576
      }
    };

    // Warm-up
    await renderHook(meta);

    const durations: number[] = [];
    for (let i = 0; i < 20; i++) {
      const start = performance.now();
      await renderHook(meta);
      durations.push(performance.now() - start);
    }

    const avg = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    const sorted = [...durations].sort((a, b) => a - b);
    const p99Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99));
    const p99 = sorted[p99Index]!;

    expect(avg).toBeLessThan(5.0);
    expect(p99).toBeLessThan(15.0);
  });
});
