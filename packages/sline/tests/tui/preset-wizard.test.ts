import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { BUILTIN_PRESETS } from '@sline/core';
import {
  canSavePreset,
  isBuiltinPreset,
  deletePreset,
  generateCustomPresetName,
  validatePresetName,
  STYLE_CHOICES,
  PresetWizard
} from '../../src/tui/components/PresetWizard.js';
import { PresetModal, getPresetNames } from '../../src/tui/components/PresetModal.js';
import { App } from '../../src/tui/App.js';
import {
  PRESET_FOOTER_ACTIONS,
  WIZARD_HUB_FOOTER_ACTIONS,
  WIZARD_NAME_FOOTER_ACTIONS,
  WIZARD_WIDGETS_FOOTER_ACTIONS,
  WIZARD_PICKER_FOOTER_ACTIONS
} from '../../src/tui/components/Footer.js';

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

// Isolate filesystem & hook side effects in TUI tests (never touch ~/.config/sline or ~/.gemini)
vi.mock('@sline/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@sline/core')>();
  return {
    ...actual,
    saveConfig: vi.fn()
  };
});

vi.mock('../../src/adapters/index.js', () => ({
  deployHookFiles: vi.fn(),
  syncAntigravitySettings: vi.fn(),
  registerTrustedHook: vi.fn()
}));

describe('Preset Editor Helper Functions', () => {
  it('identifies all built-in presets', () => {
    expect(isBuiltinPreset('default')).toBe(true);
    expect(isBuiltinPreset('minimal')).toBe(true);
    expect(isBuiltinPreset('power-user')).toBe(true);
    expect(isBuiltinPreset('quota-tracker')).toBe(true);
    expect(isBuiltinPreset('custom-work')).toBe(false);
    expect(isBuiltinPreset('unknown-preset')).toBe(false);
  });

  it('generates unique custom preset names when customizing built-in presets', () => {
    expect(
      generateCustomPresetName('quota-tracker', ['default', 'minimal', 'power-user', 'quota-tracker'])
    ).toBe('quota-tracker-custom');

    expect(
      generateCustomPresetName('quota-tracker', [
        'default',
        'quota-tracker',
        'quota-tracker-custom'
      ])
    ).toBe('quota-tracker-custom-2');

    expect(
      generateCustomPresetName('quota-tracker', [
        'quota-tracker-custom',
        'quota-tracker-custom-2'
      ])
    ).toBe('quota-tracker-custom-3');
  });

  it('validates preset names via validatePresetName', () => {
    expect(validatePresetName('my-custom_1')).toBeNull();
    expect(validatePresetName('')).toContain('cannot be empty');
    expect(validatePresetName('   ')).toContain('cannot be empty');
    expect(validatePresetName('bad name')).toContain('Only letters');
    expect(validatePresetName('bad/name')).toContain('Only letters');
    expect(validatePresetName('quota-tracker')).toContain('built-in');

    // Duplicate check against existing custom presets
    expect(
      validatePresetName('existing-one', { existingPresetNames: ['existing-one'] })
    ).toContain('already exists');
    // Allowing same name when editing that preset
    expect(
      validatePresetName('existing-one', {
        existingPresetNames: ['existing-one'],
        originalPresetName: 'existing-one'
      })
    ).toBeNull();
  });

  it('validates canSavePreset constraints for hub-based editor', () => {
    const validWidgets = [{ id: 'model-name', enabled: true }];

    expect(canSavePreset({ name: 'my-custom-preset', step: 'hub', widgets: validWidgets })).toBe(true);
    expect(canSavePreset({ name: 'my-custom-preset', widgets: validWidgets })).toBe(true);

    // Non-hub sub-views cannot directly save
    expect(canSavePreset({ name: 'my-custom-preset', step: 'name', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'my-custom-preset', step: 'theme', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'my-custom-preset', step: 'style', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'my-custom-preset', step: 'widgets', widgets: validWidgets })).toBe(false);

    // Invalid names
    expect(canSavePreset({ name: '', step: 'hub', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: '   ', step: 'hub', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'invalid/preset', step: 'hub', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'name with spaces', step: 'hub', widgets: validWidgets })).toBe(false);

    // Built-in preset names are protected
    expect(canSavePreset({ name: 'default', step: 'hub', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'minimal', step: 'hub', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'power-user', step: 'hub', widgets: validWidgets })).toBe(false);
    expect(canSavePreset({ name: 'quota-tracker', step: 'hub', widgets: validWidgets })).toBe(false);

    // Must have >= 1 enabled widget
    expect(canSavePreset({ name: 'my-preset', step: 'hub', widgets: [] })).toBe(false);
    expect(
      canSavePreset({ name: 'my-preset', step: 'hub', widgets: [{ id: 'model-name', enabled: false }] })
    ).toBe(false);
  });

  it('exposes all 9 label x meter STYLE_CHOICES', () => {
    expect(STYLE_CHOICES).toHaveLength(9);
    const labels = STYLE_CHOICES.map(c => c.label);
    expect(labels).toEqual([
      'compact · bar',
      'compact · dots',
      'compact · text',
      'verbose · bar',
      'verbose · dots',
      'verbose · text',
      'none · bar',
      'none · dots',
      'none · text'
    ]);
  });
});

describe('PresetModal Consistency & Formatting', () => {
  it('lists all built-in presets and custom presets identically via getPresetNames', () => {
    const config: any = {
      theme: 'antigravity-neon',
      language: 'en',
      separator: 'pipe',
      activePreset: 'default',
      presets: {
        'team-preset': {
          description: 'Team shared statusline',
          theme: 'tokyo-night',
          separator: 'slash',
          style: { labels: 'verbose', meter: 'dots' },
          widgets: [
            { id: 'model-name', enabled: true },
            { id: 'git-branch', enabled: true }
          ]
        }
      }
    };

    const names = getPresetNames(config);
    expect(names).toEqual([
      ...Object.keys(BUILTIN_PRESETS),
      'team-preset'
    ]);

    const el = PresetModal({ config, selectedIndex: 0, windowSize: 8, width: 80 });
    expect(el.props.items.map((i: any) => i.id)).toEqual(names);

    const defaultItem = el.props.items.find((i: any) => i.id === 'default');
    expect(defaultItem.title).toContain('[built-in]');
    expect(defaultItem.subtitle).toContain('antigravity-neon');
    expect(defaultItem.subtitle).toContain('compact/bar');
    expect(defaultItem.subtitle).toContain('6 widgets');

    const customItem = el.props.items.find((i: any) => i.id === 'team-preset');
    expect(customItem.title).toContain('[custom]');
    expect(customItem.subtitle).toContain('Team shared statusline');
    expect(customItem.subtitle).toContain('tokyo-night');
    expect(customItem.subtitle).toContain('verbose/dots');
    expect(customItem.subtitle).toContain('2 widgets');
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
        widgets: [
          { id: 'model-name', enabled: true },
          { id: 'git-branch', enabled: true }
        ]
      }
    }
  };

  it('protects built-in presets from deletion', () => {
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

describe('PresetWizard Hub Editor & App Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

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
      version: 1,
      theme: 'antigravity-neon',
      language: 'en' as const,
      separator: 'pipe' as const,
      style: { labels: 'compact' as const, meter: 'bar' as const },
      wrapping: { mode: 'smart-wrap' as const, fallbackWidth: 80 },
      activePreset: 'default',
      presets: {
        ...JSON.parse(JSON.stringify(BUILTIN_PRESETS)),
        'my-custom': {
          name: 'my-custom',
          description: 'Custom dev profile',
          theme: 'tokyo-night',
          separator: 'slash' as const,
          style: { labels: 'compact' as const, meter: 'bar' as const },
          language: 'ja' as const,
          widgets: [
            { id: 'model-name', enabled: true },
            { id: 'quota', enabled: true, showResetTimer: true },
            { id: 'git-branch', enabled: true }
          ]
        }
      },
      widgets: [
        { id: 'model-name', enabled: true },
        { id: 'quota', enabled: true, showResetTimer: true }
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

  async function renderStandaloneWizard(props: Partial<React.ComponentProps<typeof PresetWizard>> = {}) {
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
    const onDraftChange = vi.fn();

    const instance = render(
      React.createElement(PresetWizard, {
        onSave,
        onCancel,
        onDraftChange,
        columns: 80,
        ...props
      }),
      { stdout, stdin, debug: true }
    );

    const delay = (ms = 40) => new Promise(r => setTimeout(r, ms));
    await delay(40);

    return {
      instance,
      onSave,
      onCancel,
      onDraftChange,
      getOutput: () => output,
      clearOutput: () => {
        output = '';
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

  it('exports footer action sets for Presets and all Wizard sub-views', () => {
    expect(PRESET_FOOTER_ACTIONS.map(a => a.key)).toEqual(
      expect.arrayContaining(['[N]', '[E]', '[D]', '[Enter]', '[Esc]'])
    );
    expect(WIZARD_HUB_FOOTER_ACTIONS.map(a => a.key)).toEqual(
      expect.arrayContaining(['[↑/↓]', '[Enter]', '[S]', '[Esc]'])
    );
    expect(WIZARD_NAME_FOOTER_ACTIONS.map(a => a.key)).toEqual(
      expect.arrayContaining(['[Enter]', '[Esc]'])
    );
    expect(WIZARD_WIDGETS_FOOTER_ACTIONS.map(a => a.key)).toEqual(
      expect.arrayContaining(['[Space]', '[Shift+↑/↓]', '[Enter]', '[Esc]'])
    );
    expect(WIZARD_PICKER_FOOTER_ACTIONS.map(a => a.key)).toEqual(
      expect.arrayContaining(['[↑/↓]', '[Enter]', '[Esc]'])
    );
  });

  it('renders minimalist borderless UI without emojis, cyan borders, or inline key hints', async () => {
    const wizard = await renderStandaloneWizard({
      initialPresetName: 'my-clean-preset',
      isEditing: true,
      mode: 'edit',
      initialPreset: {
        theme: 'antigravity-neon',
        separator: 'pipe',
        language: 'en',
        style: { labels: 'compact', meter: 'bar' },
        widgets: [{ id: 'model-name', enabled: true }]
      }
    });

    try {
      const hubOutput = wizard.getOutput();
      expect(hubOutput).toContain('Edit Preset: my-clean-preset');
      expect(hubOutput).toContain('Name');
      expect(hubOutput).toContain('Widgets');
      expect(hubOutput).toContain('Style');
      expect(hubOutput).toContain('Separator');
      expect(hubOutput).toContain('Theme');
      expect(hubOutput).toContain('Language');

      // Minimalist UI assertions: no sparkle emoji, no rounded border glyphs, no inline hint bars
      expect(hubOutput).not.toContain('✨');
      expect(hubOutput).not.toContain('╭');
      expect(hubOutput).not.toContain('╰');
      expect(hubOutput).not.toContain('[Typing] Input Name');
      expect(hubOutput).not.toContain('[Enter] Next');
      expect(hubOutput).not.toContain('[Esc] Back');
      expect(hubOutput).not.toContain('Step 1/7');

      // Check Name sub-view also has no emoji or inline hint bar
      wizard.clearOutput();
      await wizard.sendKey('\r');
      const nameOutput = wizard.getOutput();
      expect(nameOutput).toContain('Rename Preset');
      expect(nameOutput).not.toContain('✨');
      expect(nameOutput).not.toContain('╭');
      expect(nameOutput).not.toContain('[Typing]');
      expect(nameOutput).not.toContain('[Enter] Next');
    } finally {
      wizard.cleanup();
    }
  });

  it('new preset flow: [N] -> inline name prompt -> Hub -> edit style -> [S] save & apply', async () => {
    const app = await createTestApp();
    try {
      // 1. Open presets mode
      await app.sendKey('p');
      expect(app.getOutput()).toContain('Statusline Presets');

      // 2. Press 'n' -> inline Name prompt (Esc cancels cleanly back to Presets list)
      app.clearOutput();
      await app.sendKey('n');
      expect(app.getOutput()).toContain('New Preset');
      expect(app.getOutput()).toContain('❯ Name:');
      expect(app.getOutput()).toContain('[Enter]');
      expect(app.getOutput()).toContain('Confirm');

      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getOutput()).toContain('Statusline Presets');

      // 3. Press 'n' again, enter name 'super-preset', press Enter -> Hub
      app.clearOutput();
      await app.sendKey('n');
      await app.sendKey('super-preset');
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getOutput()).toContain('New Preset: super-preset');
      expect(app.getOutput()).toContain('Save & Apply');

      // 4. Navigate to Style row (index 2: Name=0, Widgets=1, Style=2)
      await app.sendKey('j');
      await app.sendKey('j');
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getOutput()).toContain('Widget Style');

      // 5. Move down to 'compact · dots' and apply with Enter
      await app.sendKey('j');
      expect(app.getConfig().style).toEqual({ labels: 'compact', meter: 'dots' });
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getOutput()).toContain('compact · dots');

      // 6. Save & Apply from Hub with 's'
      app.clearOutput();
      await app.sendKey('s');
      expect(app.getConfig().activePreset).toBe('super-preset');
      expect(app.getConfig().presets['super-preset']).toBeDefined();
      expect(app.getConfig().presets['super-preset']?.style).toEqual({
        labels: 'compact',
        meter: 'dots'
      });
      expect(app.getOutput()).toContain('Preset "super-preset" saved and applied!');
    } finally {
      app.cleanup();
    }
  });

  it('edits a custom preset directly in Hub and cleanly renames it on save', async () => {
    const app = await createTestApp();
    try {
      // 1. Open presets mode and navigate to 'my-custom'
      await app.sendKey('p');
      let safety = 0;
      while (!app.getOutput().includes('❯ my-custom') && safety < 10) {
        app.clearOutput();
        await app.sendKey('j');
        safety++;
      }
      expect(app.getOutput()).toContain('❯ my-custom');

      // 2. Press 'e' -> lands directly in Hub (not a 7-step tunnel)
      app.clearOutput();
      await app.sendKey('e');
      expect(app.getOutput()).toContain('Edit Preset: my-custom');
      expect(app.getOutput()).toContain('tokyo-night');

      // 3. Cursor is on Name row (index 0): press Enter to rename
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getOutput()).toContain('Rename Preset');

      // Clear 'my-custom' (9 chars) and type 'my-renamed'
      for (let i = 0; i < 9; i++) {
        await app.sendKey('\x7f', 20);
      }
      await app.sendKey('my-renamed');
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getOutput()).toContain('Edit Preset: my-renamed');

      // 4. Press 's' to save & apply renamed preset
      app.clearOutput();
      await app.sendKey('s');
      expect(app.getConfig().activePreset).toBe('my-renamed');
      expect(app.getConfig().presets['my-renamed']).toBeDefined();
      expect(app.getConfig().presets['my-custom']).toBeUndefined();
      // Preserved full widget config options (showResetTimer: true on quota)
      const savedQuota = app
        .getConfig()
        .presets['my-renamed']?.widgets.find((w: any) => w.id === 'quota');
      expect(savedQuota).toMatchObject({ id: 'quota', enabled: true, showResetTimer: true });
    } finally {
      app.cleanup();
    }
  });

  it('customizes a built-in preset by auto-generating a unique custom name and saves cleanly', async () => {
    const app = await createTestApp();
    try {
      // 1. Open presets mode and navigate to built-in 'quota-tracker' (index 3)
      await app.sendKey('p');
      let safety = 0;
      while (!app.getOutput().includes('❯ quota-tracker') && safety < 10) {
        app.clearOutput();
        await app.sendKey('j');
        safety++;
      }
      expect(app.getOutput()).toContain('❯ quota-tracker');

      // 2. Press 'e' -> lands directly in Hub as 'quota-tracker-custom'
      app.clearOutput();
      await app.sendKey('e');
      expect(app.getOutput()).toContain('Customize Preset: quota-tracker-custom');
      expect(app.getOutput()).toContain('Cloned from built-in "quota-tracker"');

      // 3. Save immediately with 's' -> no built-in name rejection!
      app.clearOutput();
      await app.sendKey('s');
      expect(app.getConfig().activePreset).toBe('quota-tracker-custom');
      expect(app.getConfig().presets['quota-tracker-custom']).toBeDefined();
      expect(app.getConfig().presets['quota-tracker']).toBeDefined();
      expect(app.getOutput()).toContain('Preset "quota-tracker-custom" saved and applied!');
    } finally {
      app.cleanup();
    }
  });

  it('supports enabled-first widget ordering, toggling, Shift+J/K reordering, and preserves widget options', async () => {
    const wizard = await renderStandaloneWizard({
      initialPresetName: 'widget-test',
      isEditing: true,
      mode: 'edit',
      initialPreset: {
        theme: 'antigravity-neon',
        separator: 'pipe',
        language: 'en',
        style: { labels: 'compact', meter: 'bar' },
        widgets: [
          { id: 'model-name', enabled: true },
          { id: 'quota', enabled: true, showResetTimer: true },
          { id: 'git-branch', enabled: true }
        ]
      }
    });

    try {
      // Navigate to Widgets row (index 1) and enter
      await wizard.sendKey('j');
      wizard.clearOutput();
      await wizard.sendKey('\r');
      expect(wizard.getOutput()).toContain('Preset Widgets (3/29)');

      // Reorder index 0 ('model-name') DOWN with 'J' -> ['quota', 'model-name', 'git-branch']
      await wizard.sendKey('J');

      // Navigate down to index 3 (first inactive widget) and toggle ON with Space
      await wizard.sendKey('j'); // index 2 ('git-branch')
      await wizard.sendKey('j'); // index 3 (inactive)
      await wizard.sendKey(' '); // now 4 active widgets!

      // Confirm widgets sub-view with Enter
      wizard.clearOutput();
      await wizard.sendKey('\r');
      expect(wizard.getOutput()).toContain('4/29 active');

      // Save from Hub with 's'
      await wizard.sendKey('s');
      expect(wizard.onSave).toHaveBeenCalledTimes(1);
      const savedPreset = wizard.onSave.mock.calls[0]![1];
      expect(savedPreset.widgets).toHaveLength(4);
      // First widget is now 'quota' with showResetTimer preserved!
      expect(savedPreset.widgets[0]).toMatchObject({
        id: 'quota',
        enabled: true,
        showResetTimer: true
      });
      expect(savedPreset.widgets[1]).toMatchObject({
        id: 'model-name',
        enabled: true
      });
      expect(savedPreset.widgets[2]).toMatchObject({
        id: 'git-branch',
        enabled: true
      });
    } finally {
      wizard.cleanup();
    }
  });

  it('updates LivePreview in real time while drafting and restores cleanly on Esc cancel', async () => {
    const app = await createTestApp();
    try {
      const originalTheme = app.getConfig().theme;
      const originalSeparator = app.getConfig().separator;
      const originalPreset = app.getConfig().activePreset;

      // 1. Open presets -> press 'e' on 'default' (customizes as 'default-custom')
      await app.sendKey('p');
      await app.sendKey('e');
      expect(app.getOutput()).toContain('Customize Preset: default-custom');

      // 2. Navigate to Theme row (index 4: Name=0, Widgets=1, Style=2, Separator=3, Theme=4)
      await app.sendKey('j');
      await app.sendKey('j');
      await app.sendKey('j');
      await app.sendKey('j');
      await app.sendKey('\r');

      // Hover next theme with 'j' -> live preview config updates immediately!
      await app.sendKey('j');
      expect(app.getConfig().theme).toBe('catppuccin-mocha');

      // Press Esc in Theme sub-view -> reverts live preview back to committed theme!
      await app.sendKey('\x1b', 80);
      expect(app.getConfig().theme).toBe('antigravity-neon');

      // 3. Navigate up to Separator row (index 3), open, hover 'bullet', commit with Enter
      await app.sendKey('k');
      await app.sendKey('\r');
      await app.sendKey('j');
      expect(app.getConfig().separator).toBe('bullet');
      await app.sendKey('\r');
      expect(app.getConfig().separator).toBe('bullet');

      // 4. Press Esc from Hub -> cancels entire editor and restores pre-wizard config cleanly!
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getOutput()).toContain('Statusline Presets');
      expect(app.getConfig().theme).toBe(originalTheme);
      expect(app.getConfig().separator).toBe(originalSeparator);
      expect(app.getConfig().activePreset).toBe(originalPreset);
    } finally {
      app.cleanup();
    }
  });

  it('deletes custom preset with "d" in presets mode and rejects deletion for built-in', async () => {
    const app = await createTestApp();
    try {
      await app.sendKey('p');
      expect(app.getOutput()).toContain('Statusline Presets');

      // Press 'd' on built-in 'default'
      app.clearOutput();
      await app.sendKey('d');
      expect(app.getOutput()).toContain('Cannot delete built-in preset');
      expect(app.getConfig().presets.default).toBeDefined();

      // Navigate to custom preset 'my-custom'
      let safetyCounter = 0;
      while (!app.getOutput().includes('❯ my-custom') && safetyCounter < 10) {
        app.clearOutput();
        await app.sendKey('j');
        safetyCounter++;
      }
      expect(app.getOutput()).toContain('❯ my-custom');

      // Press 'd' on 'my-custom'
      app.clearOutput();
      await app.sendKey('d');
      expect(app.getOutput()).toContain('Deleted preset "my-custom"');
      expect(app.getConfig().presets['my-custom']).toBeUndefined();
    } finally {
      app.cleanup();
    }
  });
});
