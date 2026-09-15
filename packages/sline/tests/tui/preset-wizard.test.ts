import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import {
  getNextWizardStep,
  getPrevWizardStep,
  canSavePreset,
  isBuiltinPreset,
  deletePreset,
  PresetWizard,
  type PresetWizardStep
} from '../../src/tui/components/PresetWizard.js';
import { App } from '../../src/tui/App.js';
import { PRESET_FOOTER_ACTIONS } from '../../src/tui/components/Footer.js';

vi.mock('ink', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ink')>();
  return {
    ...actual,
    useStdout: vi.fn(() => ({
      stdout: {
        columns: 80,
        rows: 24,
        write: () => true
      },
      write: vi.fn()
    }))
  };
});

describe('Preset Wizard Helper Functions', () => {
  it('advances through 7 steps with getNextWizardStep', () => {
    expect(getNextWizardStep('name')).toBe('language');
    expect(getNextWizardStep('language')).toBe('widgets');
    expect(getNextWizardStep('widgets')).toBe('style');
    expect(getNextWizardStep('style')).toBe('separator');
    expect(getNextWizardStep('separator')).toBe('theme');
    expect(getNextWizardStep('theme')).toBe('review');
    expect(getNextWizardStep('review')).toBe('review');
  });

  it('navigates backward through 7 steps with getPrevWizardStep', () => {
    expect(getPrevWizardStep('review')).toBe('theme');
    expect(getPrevWizardStep('theme')).toBe('separator');
    expect(getPrevWizardStep('separator')).toBe('style');
    expect(getPrevWizardStep('style')).toBe('widgets');
    expect(getPrevWizardStep('widgets')).toBe('language');
    expect(getPrevWizardStep('language')).toBe('name');
    expect(getPrevWizardStep('name')).toBe('name');
  });

  it('validates canSavePreset constraints', () => {
    const validWidgets = [{ id: 'model-name', enabled: true }];

    // Valid only when step is 'review' and name is valid and non-empty
    expect(canSavePreset({ name: 'my-custom-preset', step: 'review', widgets: validWidgets })).toBe(true);

    // Returns false if step is not 'review'
    expect(canSavePreset({ name: 'my-custom-preset', step: 'name', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'my-custom-preset', step: 'theme', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'my-custom-preset', step: 'style', widgets: validWidgets })).toBe(false);

    // Returns false if name is empty or whitespace
    expect(canSavePreset({ name: '', step: 'review', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: '   ', step: 'review', widgets: validWidgets })).toBe(false);

    // Returns false if name contains invalid characters (including spaces)
    expect(canSavePreset({ name: 'invalid/preset', step: 'review', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'invalid*name?', step: 'review', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'name with spaces', step: 'review', widgets: validWidgets })).toBe(false);

    // Returns false for built-in preset names
    expect(canSavePreset({ name: 'default', step: 'review', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'minimal', step: 'review', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'power-user', step: 'review', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'quota-tracker', step: 'review', widgets: validWidgets })).toBe(false);

    // Returns false if widgets array is empty or has no enabled widgets
    expect(canSavePreset({ name: 'my-preset', step: 'review', widgets: [] })).toBe(false);
    expect(canSavePreset({ name: 'my-preset', step: 'review', widgets: [{ id: 'model-name', enabled: false }] })).toBe(false);
  });
});

describe('Preset Deletion Logic', () => {
  const baseConfig: any = {
    theme: 'antigravity-neon',
    language: 'en',
    separator: 'pipe',
    activePreset: 'default',
    widgets: [
      { id: 'model-name', enabled: true },
      { id: 'quota', enabled: true }
    ],
    presets: {
      default: {
        theme: 'antigravity-neon',
        separator: 'pipe',
        language: 'en',
        widgets: [{ id: 'model-name', enabled: true }]
      },
      minimal: {
        theme: 'minimal',
        separator: 'bullet',
        language: 'en',
        widgets: [{ id: 'model-name', enabled: true }]
      },
      'power-user': {
        theme: 'antigravity-neon',
        separator: 'pipe',
        language: 'en',
        widgets: [{ id: 'model-name', enabled: true }]
      },
      'quota-tracker': {
        theme: 'antigravity-neon',
        separator: 'pipe',
        language: 'en',
        widgets: [{ id: 'model-name', enabled: true }]
      },
      'custom-work': {
        theme: 'tokyo-night',
        separator: 'slash',
        language: 'ja',
        widgets: [{ id: 'model-name', enabled: true }, { id: 'git-branch', enabled: true }]
      }
    }
  };

  it('identifies built-in presets and protects them from deletion', () => {
    expect(isBuiltinPreset('default')).toBe(true);
    expect(isBuiltinPreset('minimal')).toBe(true);
    expect(isBuiltinPreset('power-user')).toBe(true);
    expect(isBuiltinPreset('quota-tracker')).toBe(true);
    expect(isBuiltinPreset('custom-work')).toBe(false);
    expect(isBuiltinPreset('unknown-preset')).toBe(false);

    // Attempting to delete built-in preset fails
    const resDefault = deletePreset(baseConfig, 'default');
    expect(resDefault.success).toBe(false);
    expect(resDefault.error).toContain('Cannot delete built-in preset');
    expect(resDefault.config.presets.default).toBeDefined();

    const resMinimal = deletePreset(baseConfig, 'minimal');
    expect(resMinimal.success).toBe(false);
    expect(resMinimal.error).toContain('Cannot delete built-in preset');
  });

  it('allows deleting custom presets and removes them from presets record', () => {
    const res = deletePreset(baseConfig, 'custom-work');
    expect(res.success).toBe(true);
    expect(res.config.presets['custom-work']).toBeUndefined();
    expect(res.config.presets.default).toBeDefined();
  });

  it('falls back to "default" preset if the deleted custom preset was active', () => {
    const configWithActiveCustom = {
      ...baseConfig,
      activePreset: 'custom-work'
    };

    const res = deletePreset(configWithActiveCustom, 'custom-work');
    expect(res.success).toBe(true);
    expect(res.config.activePreset).toBe('default');
    expect(res.config.presets['custom-work']).toBeUndefined();
  });
});

describe('PresetWizard Component & App Integration', () => {
  async function createTestApp(customConfig?: Partial<any>) {
    const { render } = await import('ink');
    const { PassThrough } = await import('node:stream');

    const stdin = new PassThrough();
    (stdin as any).isTTY = true;
    (stdin as any).setRawMode = vi.fn();
    (stdin as any).ref = vi.fn();
    (stdin as any).unref = vi.fn();

    const stdout = new PassThrough();
    (stdout as any).columns = 80;
    (stdout as any).rows = 24;

    let lastOutput = '';
    stdout.on('data', chunk => {
      lastOutput += chunk.toString();
    });

    const baseConfig = {
      theme: 'antigravity-neon',
      language: 'en' as const,
      separator: 'pipe' as const,
      activePreset: 'default',
      presets: {
        default: {
          theme: 'antigravity-neon',
          separator: 'pipe',
          language: 'en',
          widgets: [
            { id: 'model-name', enabled: true },
            { id: 'quota', enabled: true }
          ]
        },
        minimal: {
          theme: 'dracula',
          separator: 'pipe',
          language: 'en',
          widgets: [{ id: 'model-name', enabled: true }]
        },
        'my-custom': {
          theme: 'tokyo-night',
          separator: 'slash',
          language: 'ja',
          widgets: [{ id: 'model-name', enabled: true }, { id: 'git-branch', enabled: true }]
        }
      },
      widgets: [
        { id: 'model-name', enabled: true },
        { id: 'quota', enabled: true }
      ],
      ...customConfig
    };

    let currentConfig = baseConfig;

    const instance = render(
      React.createElement(App as any, {
        initialConfig: baseConfig,
        onConfigChange: (cfg: any) => {
          currentConfig = cfg;
        }
      }),
      { stdout, stdin, debug: true }
    );

    const delay = (ms = 40) => new Promise(r => setTimeout(r, ms));
    await delay(40);

    return {
      instance,
      stdin,
      stdout,
      getConfig: () => currentConfig,
      getOutput: () => lastOutput,
      clearOutput: () => {
        lastOutput = '';
      },
      sendKey: async (key: string, waitMs = 50) => {
        stdin.write(key);
        await delay(waitMs);
      },
      cleanup: () => {
        instance.unmount();
      }
    };
  }

  it('validates PRESET_FOOTER_ACTIONS includes [N], [E], and [D] cues', () => {
    expect(PRESET_FOOTER_ACTIONS).toBeDefined();
    const keys = PRESET_FOOTER_ACTIONS.map(a => a.key);
    expect(keys).toContain('[N]');
    expect(keys).toContain('[E]');
    expect(keys).toContain('[D]');
  });

  it('transitions to preset-wizard view when pressing "n" in presets mode', async () => {
    const app = await createTestApp();
    try {
      // 1. Open presets mode
      await app.sendKey('p');
      expect(app.getOutput()).toContain('Statusline Presets');
      expect(app.getOutput()).toContain('[N]');

      // 2. Press 'n' to enter preset wizard
      app.clearOutput();
      await app.sendKey('n');
      expect(app.getOutput()).toContain('Preset Wizard');
      expect(app.getOutput()).toContain('Step 1/7');

      // 3. Press Esc on step 1 to cancel and return to presets mode
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getOutput()).toContain('Statusline Presets');
    } finally {
      app.cleanup();
    }
  });

  it('pre-fills wizard with selected preset when pressing "e" in presets mode', async () => {
    const app = await createTestApp();
    try {
      // 1. Open presets mode
      await app.sendKey('p');
      expect(app.getOutput()).toContain('Statusline Presets');

      // 2. Navigate down to 'minimal'
      await app.sendKey('j');

      // 3. Press 'e' to edit 'minimal'
      app.clearOutput();
      await app.sendKey('e');
      expect(app.getOutput()).toContain('Preset Wizard');
      expect(app.getOutput()).toContain('minimal');
    } finally {
      app.cleanup();
    }
  });

  it('deletes custom preset with "d" in presets mode and rejects deletion for built-in', async () => {
    const app = await createTestApp();
    try {
      // 1. Open presets mode on 'default'
      await app.sendKey('p');
      expect(app.getOutput()).toContain('Statusline Presets');

      // 2. Press 'd' on built-in 'default' -> shows warning/error status
      app.clearOutput();
      await app.sendKey('d');
      expect(app.getOutput()).toContain('Cannot delete built-in preset');
      expect(app.getConfig().presets.default).toBeDefined();

      // 3. Navigate down to custom preset 'my-custom'
      let safetyCounter = 0;
      while (!app.getOutput().includes('❯ my-custom') && safetyCounter < 10) {
        await app.sendKey('j');
        safetyCounter++;
      }
      expect(app.getOutput()).toContain('❯ my-custom');

      // 4. Press 'd' on 'my-custom' -> deletes custom preset
      app.clearOutput();
      await app.sendKey('d');
      expect(app.getOutput()).toContain('Deleted preset "my-custom"');
      expect(app.getConfig().presets['my-custom']).toBeUndefined();
    } finally {
      app.cleanup();
    }
  });

  it('PresetWizard steps through full workflow and invokes onSave on review', async () => {
    const { render } = await import('ink');
    const { PassThrough } = await import('node:stream');

    const stdin = new PassThrough();
    (stdin as any).isTTY = true;
    (stdin as any).setRawMode = vi.fn();
    (stdin as any).ref = vi.fn();
    (stdin as any).unref = vi.fn();

    const stdout = new PassThrough();
    (stdout as any).columns = 80;
    (stdout as any).rows = 24;

    let output = '';
    stdout.on('data', chunk => {
      output += chunk.toString();
    });

    const onSave = vi.fn();
    const onCancel = vi.fn();

    const instance = render(
      React.createElement(PresetWizard, {
        onSave,
        onCancel,
        columns: 80
      }),
      { stdout, stdin, debug: true }
    );

    const delay = (ms = 40) => new Promise(r => setTimeout(r, ms));
    await delay(40);

    // Step 1: Name input
    expect(output).toContain('Step 1/7');
    stdin.write('super-preset');
    await delay(40);
    stdin.write('\r'); // Enter to Step 2
    await delay(40);

    // Step 2: Language
    expect(output).toContain('Step 2/7');
    stdin.write('\r'); // Select default lang (en) to Step 3
    await delay(40);

    // Step 3: Widgets
    expect(output).toContain('Step 3/7');
    stdin.write('\r'); // Enter to Step 4
    await delay(40);

    // Step 4: Style
    expect(output).toContain('Step 4/7');
    stdin.write('\r'); // Enter to Step 5
    await delay(40);

    // Step 5: Separator
    expect(output).toContain('Step 5/7');
    stdin.write('\r'); // Enter to Step 6
    await delay(40);

    // Step 6: Theme
    expect(output).toContain('Step 6/7');
    stdin.write('\r'); // Enter to Step 7 (Review)
    await delay(40);

    // Step 7: Review
    expect(output).toContain('Step 7/7');
    expect(output).toContain('super-preset');
    stdin.write('\r'); // Enter on Review -> onSave!
    await delay(40);

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0]).toBe('super-preset');
    expect(onSave.mock.calls[0][1]).toBeDefined();

    instance.unmount();
  });
});
