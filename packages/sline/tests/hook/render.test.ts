import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { renderHook, renderStatuslineSync } from '../../src/hook/render.js';
import { writeQuotaCache } from '../../src/hook/cache.js';
import { getDefaultConfig, applyPreset } from '@sline/core';

describe('Hook Runtime: render engine', () => {
  let tempDir: string;
  let origConfigPath: string | undefined;
  let origCachePath: string | undefined;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-render-test-'));
    origConfigPath = process.env.SLINE_CONFIG_PATH;
    origCachePath = process.env.SLINE_QUOTA_CACHE_PATH;

    process.env.SLINE_CACHE_DIR = tempDir;
    process.env.SLINE_QUOTA_CACHE_PATH = path.join(tempDir, 'real_quota_cache.json');
    process.env.SLINE_CONFIG_PATH = path.join(tempDir, 'config.json');
  });

  afterEach(() => {
    if (origConfigPath !== undefined) process.env.SLINE_CONFIG_PATH = origConfigPath;
    else delete process.env.SLINE_CONFIG_PATH;

    if (origCachePath !== undefined) process.env.SLINE_QUOTA_CACHE_PATH = origCachePath;
    else delete process.env.SLINE_QUOTA_CACHE_PATH;

    delete process.env.SLINE_CACHE_DIR;
    delete process.env.DISABLE_QUOTA_HOOK;

    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  it('renders statusline with model, quota, context, and git branch', async () => {
    const meta = {
      model: { id: 'gemini-3.5-flash', display_name: 'Gemini 3.5 Flash (High)' },
      conversation_id: 'conv-test-1',
      context_window: {
        total_input_tokens: 5000,
        total_output_tokens: 1200,
        used_percentage: 15.0,
        context_window_size: 1048576
      }
    };

    writeQuotaCache(
      {
        updatedAt: Date.now(),
        models: {
          gemini35flashhigh: { remaining_percentage: 85.0, refreshes_in: '2h 15m' }
        }
      },
      process.env.SLINE_QUOTA_CACHE_PATH
    );

    const output = await renderHook(meta);
    expect(output).toContain('Gemini 3.5 Flash (High)');
    expect(output).toContain('hourly');
    expect(output).toContain('█████████░');
  });

  it('handles multi-line smart wrapping for constrained terminal width', async () => {
    const meta = {
      terminal_width: 35,
      model: { display_name: 'Claude 3.7 Sonnet Thinking' }
    };

    const output = await renderHook(meta);
    const lines = output.split('\n');
    expect(lines.length).toBeGreaterThan(1);
  });

  it('falls back cleanly to shortcut bar when config has all widgets disabled', async () => {
    fs.writeFileSync(process.env.SLINE_CONFIG_PATH!, JSON.stringify({ widgets: [{ id: 'model-name', enabled: false }] }), 'utf8');

    const meta = {
      model: { display_name: 'Gemini 3.5 Pro' }
    };

    const output = await renderHook(meta);
    expect(output).toBe('? for shortcuts | Gemini 3.5 Pro');
  });

  it('returns empty string when DISABLE_QUOTA_HOOK is set', async () => {
    process.env.DISABLE_QUOTA_HOOK = '1';
    const output = await renderHook({ model: { display_name: 'Gemini 3.5 Flash' } });
    expect(output).toBe('');
  });

  it('handles complex agentic session meta with subagents and background tasks', async () => {
    const meta = {
      model: { display_name: 'Gemini 3.5 Flash' },
      agent_state: 'working',
      subagents: [
        { id: 'sub-1', status: 'running' },
        { id: 'sub-2', status: 'running' },
        { id: 'sub-3', status: 'completed' }
      ],
      background_tasks_count: 2,
      pending_input_count: 1,
      artifacts_count: 5
    };

    const output = await renderHook(meta);
    expect(output).toBeDefined();
    expect(output.length).toBeGreaterThan(0);
  });

  it('propagates preset style meters into renderStatuslineSync', () => {
    const def = getDefaultConfig();
    const defaultOut = renderStatuslineSync(def, { model: { display_name: 'Gemini 3.5 Flash' } });
    const stripAnsi = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');
    const cleanDefault = stripAnsi(defaultOut);
    expect(cleanDefault).toContain('█');
    expect(cleanDefault).not.toContain('Model:');

    const quotaCfg = applyPreset(def, 'quota-tracker');
    const quotaOut = renderStatuslineSync(quotaCfg, { model: { display_name: 'Gemini 3.5 Flash' } });
    const cleanQuota = stripAnsi(quotaOut);
    expect(cleanQuota).toContain('●');
  });
});
