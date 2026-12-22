import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { renderHook, renderStatuslineSync } from '../../src/hook/render.js';
import { writeQuotaCache } from '../../src/hook/cache.js';
import { getDefaultConfig, applyPreset, stripAnsi } from '@sline/core';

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
    const cleanOutput = stripAnsi(output);
    expect(cleanOutput).toContain('Gemini 3.5 Flash (High)');
    expect(cleanOutput).toContain('hourly');
    expect(cleanOutput).toContain('█████████░ 85%');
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

  it('renders live meta.quota and updates disk cache immediately, overriding stale mock cache', async () => {
    // 1. Pre-populate disk cache with stale mock data (user_49, 99%, 49m)
    writeQuotaCache(
      {
        updatedAt: Date.now() - 100000,
        email: 'user_49@example.com',
        planTier: 'Free',
        models: {
          gemini37flashhigh: { remaining_percentage: 99, refreshes_in: '49m' }
        }
      },
      process.env.SLINE_QUOTA_CACHE_PATH
    );

    // 2. Pass live session meta with real user, plan, and quota
    const liveMeta = {
      model: { id: 'Gemini 3.7 Flash (High)', display_name: 'Gemini 3.7 Flash (High)' },
      email: 'asherjohn48@gmail.com',
      plan_tier: 'Google AI Pro',
      quota: {
        'gemini-5h': {
          remaining_fraction: 0.3759,
          reset_time: new Date(Date.now() + 3 * 3600 * 1000).toISOString(),
          reset_in_seconds: 10800
        },
        'gemini-weekly': {
          remaining_fraction: 0.7482,
          reset_time: new Date(Date.now() + 6 * 86400 * 1000).toISOString(),
          reset_in_seconds: 518400
        }
      }
    };

    const output = await renderHook(liveMeta);
    const cleanOutput = stripAnsi(output);

    // Statusline must render real quota (37.59% -> 4/10 bar blocks + 37%), not stale 99% (10/10 blocks)
    expect(cleanOutput).toContain('Gemini 3.7 Flash (High)');
    expect(cleanOutput).toContain('████░░░░░░ 37%');
    expect(cleanOutput).not.toContain('██████████');

    // Disk cache must be updated with real email and real quota
    const updatedCacheContent = JSON.parse(fs.readFileSync(process.env.SLINE_QUOTA_CACHE_PATH!, 'utf8'));
    expect(updatedCacheContent.email).toBe('asherjohn48@gmail.com');
    expect(updatedCacheContent.planTier).toBe('Google AI Pro');
    expect(updatedCacheContent.models.gemini.remaining_percentage).toBeCloseTo(37.59, 1);
  });

  it('prunes stale disk cache entries when live meta.quota arrives for Orchestrator (Neon)', async () => {
    const pastReset = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    writeQuotaCache(
      {
        updatedAt: Date.now() - 100000,
        models: {
          claudesonnet55medium: {
            remaining_percentage: 20.12,
            reset_time: pastReset,
            refreshes_in: 'reset now'
          }
        }
      },
      process.env.SLINE_QUOTA_CACHE_PATH
    );

    const cfg = applyPreset(getDefaultConfig(), 'quota-tracker');
    const liveMeta = {
      model: { id: 'gemini-pro-orchestrator-neon', display_name: 'Orchestrator (Neon)' },
      quota: {
        'gemini-5h': {
          remaining_fraction: 0.6249,
          reset_time: new Date(Date.now() + 3 * 3600 * 1000).toISOString(),
          reset_in_seconds: 10800
        },
        'gemini-weekly': {
          remaining_fraction: 0.3186,
          reset_time: new Date(Date.now() + 5 * 86400 * 1000).toISOString(),
          reset_in_seconds: 432000
        },
        '3p-5h': {
          remaining_fraction: 1,
          reset_time: new Date(Date.now() + 5 * 3600 * 1000).toISOString(),
          reset_in_seconds: 18000
        },
        '3p-weekly': {
          remaining_fraction: 0.5,
          reset_time: new Date(Date.now() + 3 * 86400 * 1000).toISOString(),
          reset_in_seconds: 259200
        }
      }
    };

    const output = await renderHook(liveMeta, cfg);
    const cleanOutput = stripAnsi(output);

    expect(cleanOutput).toContain('62%');
    expect(cleanOutput).toContain('31%');
    expect(cleanOutput).not.toContain('20%');
    expect(cleanOutput).not.toContain('reset now');

    const persistedCache = JSON.parse(fs.readFileSync(process.env.SLINE_QUOTA_CACHE_PATH!, 'utf8'));
    expect(persistedCache.models.claudesonnet55medium).toBeUndefined();
    expect(persistedCache.models.gemini.remaining_percentage).toBeCloseTo(62.49, 2);
    expect(persistedCache.weekly.gemini.remaining_percentage).toBeCloseTo(31.86, 2);
  });

  it('reads orchestrator planner/executor from sandboxed settings.json for Claude+Claude and mixed pools plus agy 1.6.1 fields', async () => {
    const origHome = process.env.SLINE_HOME_DIR;
    const settingsPath = path.join(tempDir, '.gemini', 'antigravity-cli', 'settings.json');
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
    process.env.SLINE_HOME_DIR = tempDir;

    try {
      const baseCfg = {
        ...applyPreset(getDefaultConfig(), 'quota-tracker'),
        widgets: [
          { id: 'model-name', enabled: true },
          { id: 'quota', enabled: true },
          { id: 'quota-reset-countdown', enabled: true },
          { id: 'quota-weekly', enabled: true },
          { id: 'quota-weekly-countdown', enabled: true },
          { id: 'context-used', enabled: true },
          { id: 'background-tasks', enabled: true },
          { id: 'project-path', enabled: true },
          { id: 'session-cost', enabled: true },
          { id: 'vim-mode', enabled: true }
        ]
      };
      const quota = {
        'gemini-5h': { remaining_fraction: 0.5712, reset_time: new Date(Date.now() + 2 * 3600 * 1000).toISOString() },
        'gemini-weekly': { remaining_fraction: 0.3151, reset_time: new Date(Date.now() + 4 * 86400 * 1000).toISOString() },
        '3p-5h': { remaining_fraction: 1 },
        '3p-weekly': { remaining_fraction: 0.5, reset_time: new Date(Date.now() + 5 * 86400 * 1000).toISOString() }
      };

      // Case 1: Claude planner + Claude executor under misleading "Orchestrator (Neon)"
      fs.writeFileSync(settingsPath, JSON.stringify({
        model: 'Orchestrator (Neon)',
        orchestrator: { planner: 'Claude Opus 5.5 (High)', executor: 'Claude Sonnet 5.5 (High)' }
      }), 'utf8');
      const claudeOut = stripAnsi(await renderHook({
        model: { id: 'gemini-pro-orchestrator-neon', display_name: 'Orchestrator (Neon)' },
        quota,
        task_count: 3,
        workspace: { current_dir: '/work/demo-app' },
        context_window: { remaining_percentage: 75 },
        cost: { total_usd: 0.42 },
        vim: { mode: 'NORMAL' }
      }, baseCfg));
      expect(claudeOut).toContain('Orchestrator (Opus 5.5 × Sonnet 5.5)');
      expect(claudeOut).toContain('100%');
      expect(claudeOut).toContain('reset 5h');
      expect(claudeOut).not.toContain('reset N/A');
      expect(claudeOut).toContain('50%');
      expect(claudeOut).not.toContain('57%');
      expect(claudeOut).not.toContain('31%');
      expect(claudeOut).toContain('tasks 3');
      expect(claudeOut).toContain('demo-app');
      expect(claudeOut).toContain('25.0%');
      expect(claudeOut).toContain('$0.42');
      expect(claudeOut).toContain('NORMAL');

      // Case 2: Mixed Gemini planner + Claude executor renders Option C vendor-grouped rows without duplicate inline badges
      fs.writeFileSync(settingsPath, JSON.stringify({
        model: 'Orchestrator (Neon)',
        orchestrator: { planner: 'Gemini Neon (Medium)', executor: 'Claude Sonnet 5.5 (High)' }
      }), 'utf8');
      const mixedOut = stripAnsi(await renderHook({
        model: { id: 'gemini-pro-orchestrator-neon', display_name: 'Orchestrator (Neon)' },
        quota
      }, baseCfg));
      const mixedLines = mixedOut.split('\n');
      expect(mixedLines[0]).toContain('Orchestrator (Neon × Sonnet 5.5)');
      expect(mixedLines[1]).toMatch(/^Gemini\s+5h .+ 57% \(\d+h(?: \d+m)?\) · 7d .+ 31% \(\d+d(?: \d+h)?\)$/);
      expect(mixedLines[2]).toMatch(/^Claude\s+5h .+ 100% \(5h\) · 7d .+ 50% \(\d+d(?: \d+h)?\)$/);
      expect(mixedOut).not.toContain('hourly Gemini');
      expect(mixedOut).not.toContain('weekly Gemini');
    } finally {
      if (origHome !== undefined) process.env.SLINE_HOME_DIR = origHome;
      else delete process.env.SLINE_HOME_DIR;
    }
  });
});
