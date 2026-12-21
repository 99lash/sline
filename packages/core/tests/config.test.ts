import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  DEFAULT_CONFIG,
  DEFAULT_SCHEMA_URL,
  SLINE_CONFIG_SCHEMA,
  validateConfig,
  sanitizeConfig,
  loadConfig,
  saveConfig,
  applyPreset,
  getConfigPath
} from '../src/config/index.js';

describe('configuration subsystem', () => {
  let tmpDir: string;
  let testConfigPath: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-config-test-'));
    testConfigPath = path.join(tmpDir, 'config.json');
  });

  afterEach(() => {
    if (fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('validates default configuration as completely valid', () => {
    const res = validateConfig(DEFAULT_CONFIG);
    expect(res.valid).toBe(true);
    expect(res.errors.length).toBe(0);
    expect(res.sanitized.version).toBe(1);
    expect(res.sanitized.activePreset).toBe('default');
  });

  it('sanitizes string-array widgets to full widget objects', () => {
    const raw = {
      version: 1,
      activePreset: 'default',
      widgets: ['quota', 'git-branch', { id: 'memory-usage', enabled: false }]
    };
    const sanitized = sanitizeConfig(raw);
    expect(sanitized.widgets.length).toBe(3);
    expect(sanitized.widgets[0]).toEqual({ id: 'quota', enabled: true });
    expect(sanitized.widgets[1]).toEqual({ id: 'git-branch', enabled: true });
    expect(sanitized.widgets[2]).toEqual({ id: 'memory-usage', enabled: false });
  });

  it('normalizes missing fields with defaults gracefully without throwing', () => {
    const sanitized = sanitizeConfig({});
    expect(sanitized.version).toBe(1);
    expect(sanitized.language).toBe('en');
    expect(sanitized.theme).toBe('antigravity-neon');
    expect(sanitized.separator).toBe('pipe');
    expect(sanitized.wrapping.mode).toBe('smart-wrap');
    expect(sanitized.wrapping.fallbackWidth).toBe(80);
    expect(sanitized.widgets.length).toBeGreaterThan(0);
  });

  it('handles corrupted JSON and missing config files safely', () => {
    // Non-existent path creates and returns default config
    const loaded = loadConfig(testConfigPath);
    expect(loaded.version).toBe(1);
    expect(fs.existsSync(testConfigPath)).toBe(true);

    // Corrupted file content falls back to default
    fs.writeFileSync(testConfigPath, 'INVALID JSON CONTENT { [', 'utf8');
    const fallbackLoaded = loadConfig(testConfigPath);
    expect(fallbackLoaded.version).toBe(1);
    expect(fallbackLoaded.activePreset).toBe('default');
  });

  it('handles UTF-8 BOM characters cleanly', () => {
    const bomJson = '\uFEFF' + JSON.stringify({ ...DEFAULT_CONFIG, theme: 'nord' });
    fs.writeFileSync(testConfigPath, bomJson, 'utf8');

    const loaded = loadConfig(testConfigPath);
    expect(loaded.theme).toBe('nord');
  });

  it('saves and loads configuration atomically', () => {
    const customConfig = {
      ...DEFAULT_CONFIG,
      theme: 'catppuccin-mocha',
      language: 'zh-tw' as const,
      separator: 'dot' as const
    };

    saveConfig(customConfig, testConfigPath);
    const loaded = loadConfig(testConfigPath);

    expect(loaded.theme).toBe('catppuccin-mocha');
    expect(loaded.language).toBe('zh-tw');
    expect(loaded.separator).toBe('dot');
  });

  it('applies preset updates cleanly', () => {
    const base = sanitizeConfig(DEFAULT_CONFIG);
    const updated = applyPreset(base, 'minimal');

    expect(updated.activePreset).toBe('minimal');
    expect(updated.theme).toBe('minimal');
    expect(updated.separator).toBe('bullet');
    expect(updated.style).toEqual({ labels: 'compact', meter: 'text' });
    expect(updated.widgets.length).toBe(3);
    expect(updated.widgets.map(w => w.id)).toEqual(['model-name', 'quota', 'git-branch']);

    const quotaTracker = applyPreset(updated, 'quota-tracker');
    expect(quotaTracker.style).toEqual({ labels: 'compact', meter: 'dots' });
  });

  it('preserves valid style and sanitizes invalid style fields on config root', () => {
    const valid = sanitizeConfig({
      ...DEFAULT_CONFIG,
      style: { labels: 'verbose', meter: 'dots', meterWidth: 8, showPercentage: false }
    });
    expect(valid.style).toEqual({ labels: 'verbose', meter: 'dots', meterWidth: 8, showPercentage: false });

    const invalid = sanitizeConfig({
      ...DEFAULT_CONFIG,
      style: { labels: 'bogus', meter: 'invalid', meterWidth: -5, showPercentage: 'yes' }
    });
    expect(invalid.style).toEqual({ labels: 'compact', meter: 'bar' });
  });

  it('sanitizes showPercentage on presets and widget configs and exposes it in schema', () => {
    const sanitized = sanitizeConfig({
      ...DEFAULT_CONFIG,
      widgets: [
        { id: 'quota', enabled: true, style: { showPercentage: false } },
        { id: 'context-used', enabled: true, style: { showPercentage: 'nope' as unknown as boolean } }
      ],
      presets: {
        custom: {
          style: { labels: 'compact', meter: 'dots', showPercentage: false },
          widgets: ['quota']
        }
      }
    });

    expect(sanitized.widgets[0]?.style).toEqual({ showPercentage: false });
    expect(sanitized.widgets[1]?.style).toBeUndefined();
    expect(sanitized.presets.custom?.style).toEqual({ labels: 'compact', meter: 'dots', showPercentage: false });

    expect(SLINE_CONFIG_SCHEMA.properties.style.properties.showPercentage).toEqual({ type: 'boolean' });
    expect(SLINE_CONFIG_SCHEMA.properties.widgets.items.properties.style.properties.showPercentage).toEqual({ type: 'boolean' });
    expect(SLINE_CONFIG_SCHEMA.properties.presets.additionalProperties.properties.style.properties.showPercentage).toEqual({ type: 'boolean' });
  });
});
