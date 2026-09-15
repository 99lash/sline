import { describe, it, expect } from 'vitest';
import { BUILTIN_PRESETS } from '../src/config/presets.js';

describe('presets definitions', () => {
  it('contains all 4 required built-in presets', () => {
    expect(BUILTIN_PRESETS.default).toBeDefined();
    expect(BUILTIN_PRESETS.minimal).toBeDefined();
    expect(BUILTIN_PRESETS['power-user']).toBeDefined();
    expect(BUILTIN_PRESETS['quota-tracker']).toBeDefined();
  });

  it('default preset has balanced widgets and neon theme', () => {
    const p = BUILTIN_PRESETS.default;
    expect(p.theme).toBe('antigravity-neon');
    expect(p.separator).toBe('pipe');
    expect(p.style).toEqual({ labels: 'compact', meter: 'bar' });
    const ids = p.widgets.map(w => (typeof w === 'string' ? w : w.id));
    expect(ids).toContain('model-name');
    expect(ids).toContain('quota');
    expect(ids).toContain('context-used');
    expect(ids).toContain('git-branch');
    expect(ids).toContain('vcs-dirty');
    expect(ids).toContain('memory-usage');
  });

  it('minimal preset is lightweight with minimal theme and bullet separator', () => {
    const p = BUILTIN_PRESETS.minimal;
    expect(p.theme).toBe('minimal');
    expect(p.separator).toBe('bullet');
    expect(p.style).toEqual({ labels: 'compact', meter: 'text' });
    const ids = p.widgets.map(w => (typeof w === 'string' ? w : w.id));
    expect(ids).toEqual(['model-name', 'quota', 'git-branch']);
  });

  it('power-user preset has deep observability widgets and style config', () => {
    const p = BUILTIN_PRESETS['power-user'];
    expect(p.separator).toBe('pipe');
    expect(p.style).toEqual({ labels: 'compact', meter: 'bar' });
    const ids = p.widgets.map(w => (typeof w === 'string' ? w : w.id));
    expect(ids).toContain('quota-weekly');
    expect(ids).toContain('quota-weekly-countdown');
    expect(p.widgets).toContainEqual({ id: 'quota-weekly', enabled: true });
    expect(p.widgets).toContainEqual({ id: 'quota-weekly-countdown', enabled: true });
    expect(ids).toContain('subagents');
    expect(ids).toContain('background-tasks');
    expect(ids).toContain('token-count');
    expect(ids).toContain('agent-state');
  });

  it('quota-tracker preset focuses on quotas and accounts with pipe separator and dots meter', () => {
    const p = BUILTIN_PRESETS['quota-tracker'];
    expect(p.separator).toBe('pipe');
    expect(p.style).toEqual({ labels: 'compact', meter: 'dots' });
    const ids = p.widgets.map(w => (typeof w === 'string' ? w : w.id));
    expect(ids).toContain('quota-weekly');
    expect(ids).toContain('quota-weekly-countdown');
    expect(p.widgets).toContainEqual({ id: 'quota-weekly', enabled: true });
    expect(p.widgets).toContainEqual({ id: 'quota-weekly-countdown', enabled: true });
    expect(ids).toContain('plan-tier');
    expect(ids).toContain('account-email');
  });
});
