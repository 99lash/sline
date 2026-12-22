import { describe, it, expect } from 'vitest';
import {
  orderWidgetsEnabledFirst,
  getWidgetDisplayMeta,
} from '../../src/index.js';
import { STANDARD_WIDGETS, type WidgetConfig } from '@sline/core';

describe('TUI Active Widgets Catalog & Enabled-First Ordering', () => {
  describe('orderWidgetsEnabledFirst', () => {
    it('returns all 29 standard widgets with enabled widgets first when given 3 enabled widgets', () => {
      const activeWidgets: WidgetConfig[] = [
        { id: 'model-name', enabled: true },
        { id: 'quota', enabled: true },
        { id: 'git-branch', enabled: true },
      ];

      const result = orderWidgetsEnabledFirst(activeWidgets);

      // Must have exactly all 29 canonical standard widgets
      expect(result).toHaveLength(29);

      // First 3 items are the enabled widgets in order, with enabled: true
      expect(result[0]).toMatchObject({ id: 'model-name', enabled: true });
      expect(result[1]).toMatchObject({ id: 'quota', enabled: true });
      expect(result[2]).toMatchObject({ id: 'git-branch', enabled: true });

      // Remaining 26 items must have enabled: false
      const disabledItems = result.slice(3);
      expect(disabledItems).toHaveLength(26);
      for (const item of disabledItems) {
        expect(item.enabled).toBe(false);
      }

      // Verify all 29 canonical standard IDs are present and newline aliases are excluded
      const canonicalIds = [
        'model-name',
        'quota',
        'quota-reset-countdown',
        'quota-weekly',
        'quota-weekly-countdown',
        'context-used',
        'token-count',
        'session-cost',
        'git-branch',
        'vcs-dirty',
        'vcs-type',
        'memory-usage',
        'sandbox-status',
        'background-tasks',
        'cli-version',
        'agent-state',
        'agent-profile',
        'tool-confirmation',
        'pending-input',
        'subagents',
        'artifacts',
        'conversation-id',
        'conversation-title',
        'mode',
        'vim-mode',
        'account-email',
        'plan-tier',
        'project-path',
        'project-full-path',
      ];
      expect(canonicalIds).toHaveLength(29);

      const resultIds = result.map(w => w.id);
      for (const id of canonicalIds) {
        expect(resultIds).toContain(id);
      }
      expect(resultIds).not.toContain('n');
      expect(resultIds).not.toContain('newline');
    });

    it('preserves any custom widget configs (both enabled and disabled)', () => {
      // 1. Custom widget enabled
      const withCustom: WidgetConfig[] = [
        { id: 'model-name', enabled: true },
        { id: 'custom-clock', enabled: true, type: 'command', command: 'date +%H:%M' },
        { id: 'quota', enabled: true },
      ];

      const resultWithCustom = orderWidgetsEnabledFirst(withCustom);
      // 29 standard widgets + 1 custom widget = 30 widgets
      expect(resultWithCustom).toHaveLength(30);
      expect(resultWithCustom[0]).toMatchObject({ id: 'model-name', enabled: true });
      expect(resultWithCustom[1]).toMatchObject({
        id: 'custom-clock',
        enabled: true,
        type: 'command',
        command: 'date +%H:%M',
      });
      expect(resultWithCustom[2]).toMatchObject({ id: 'quota', enabled: true });

      // 2. Custom widget disabled
      const withDisabledCustom: WidgetConfig[] = [
        { id: 'model-name', enabled: true },
        { id: 'custom-script', enabled: false, type: 'command', command: 'echo hi' },
      ];

      const resultDisabledCustom = orderWidgetsEnabledFirst(withDisabledCustom);
      expect(resultDisabledCustom).toHaveLength(30);
      expect(resultDisabledCustom[0]).toMatchObject({ id: 'model-name', enabled: true });
      const customItem = resultDisabledCustom.find(w => w.id === 'custom-script');
      expect(customItem).toBeDefined();
      expect(customItem).toMatchObject({
        id: 'custom-script',
        enabled: false,
        type: 'command',
        command: 'echo hi',
      });

      // 3. Preserves custom properties on standard widgets (e.g. showResetTimer)
      const withProps: WidgetConfig[] = [
        { id: 'quota', enabled: true, showResetTimer: true },
      ];
      const resultProps = orderWidgetsEnabledFirst(withProps);
      expect(resultProps[0]).toMatchObject({
        id: 'quota',
        enabled: true,
        showResetTimer: true,
      });
    });

    it('handles empty or undefined input gracefully returning 29 disabled standard widgets', () => {
      const fromEmpty = orderWidgetsEnabledFirst([]);
      expect(fromEmpty).toHaveLength(29);
      expect(fromEmpty.every(w => !w.enabled)).toBe(true);

      const fromUndef = orderWidgetsEnabledFirst(undefined as any);
      expect(fromUndef).toHaveLength(29);
      expect(fromUndef.every(w => !w.enabled)).toBe(true);
    });
  });

  describe('toggling behavior', () => {
    it('enables an inactive widget and moves it to the end of the enabled list', () => {
      const initial = orderWidgetsEnabledFirst([
        { id: 'model-name', enabled: true },
        { id: 'quota', enabled: true },
        { id: 'git-branch', enabled: true },
      ]);

      expect(initial.slice(0, 3).map(w => w.id)).toEqual(['model-name', 'quota', 'git-branch']);

      // Target inactive widget 'context-used'
      const targetId = 'context-used';
      const inactiveIdx = initial.findIndex(w => w.id === targetId);
      expect(inactiveIdx).toBeGreaterThanOrEqual(3);
      expect(initial[inactiveIdx]!.enabled).toBe(false);

      // Simulate Space toggle: enable the widget and reorder
      const toggled = initial.map((w, idx) =>
        idx === inactiveIdx ? { ...w, enabled: true } : w
      );
      const reordered = orderWidgetsEnabledFirst(toggled);

      expect(reordered).toHaveLength(29);
      // 'context-used' must be moved to the end of the enabled list (index 3)
      expect(reordered.slice(0, 4).map(w => w.id)).toEqual([
        'model-name',
        'quota',
        'git-branch',
        'context-used',
      ]);
      expect(reordered[3]!.enabled).toBe(true);

      // The remaining 25 widgets must be disabled
      expect(reordered.slice(4)).toHaveLength(25);
      expect(reordered.slice(4).every(w => !w.enabled)).toBe(true);
    });

    it('disables an active widget and moves it into the inactive list', () => {
      const activeFour = orderWidgetsEnabledFirst([
        { id: 'model-name', enabled: true },
        { id: 'quota', enabled: true },
        { id: 'git-branch', enabled: true },
        { id: 'context-used', enabled: true },
      ]);

      expect(activeFour.slice(0, 4).map(w => w.id)).toEqual([
        'model-name',
        'quota',
        'git-branch',
        'context-used',
      ]);

      // Disable 'quota' (index 1)
      const quotaIdx = activeFour.findIndex(w => w.id === 'quota');
      expect(quotaIdx).toBe(1);

      const toggled = activeFour.map((w, idx) =>
        idx === quotaIdx ? { ...w, enabled: false } : w
      );
      const reordered = orderWidgetsEnabledFirst(toggled);

      expect(reordered).toHaveLength(29);
      // Enabled widgets must now be 3: model-name, git-branch, context-used
      expect(reordered.slice(0, 3).map(w => w.id)).toEqual([
        'model-name',
        'git-branch',
        'context-used',
      ]);
      expect(reordered.slice(0, 3).every(w => w.enabled)).toBe(true);

      // 'quota' must be in the inactive list (index >= 3)
      const newQuotaIdx = reordered.findIndex(w => w.id === 'quota');
      expect(newQuotaIdx).toBeGreaterThanOrEqual(3);
      expect(reordered[newQuotaIdx]!.enabled).toBe(false);
    });
  });

  describe('clean titles without emojis', () => {
    it('ensures getWidgetDisplayMeta produces clean names without emoji prefixes for all standard widgets', () => {
      for (const def of STANDARD_WIDGETS) {
        const meta = getWidgetDisplayMeta({ id: def.id, enabled: true });
        expect(meta.name).not.toMatch(/[\p{Extended_Pictographic}\u2600-\u27BF]/u);
        expect(meta.name.trim().length).toBeGreaterThan(0);
      }

      // Check key canonical widget clean names
      expect(getWidgetDisplayMeta({ id: 'model-name', enabled: true }).name).toBe('Model Name');
      expect(getWidgetDisplayMeta({ id: 'quota', enabled: true }).name).toBe('Hourly Quota');
      expect(getWidgetDisplayMeta({ id: 'context-used', enabled: true }).name).toBe('Context Used');
      expect(getWidgetDisplayMeta({ id: 'git-branch', enabled: true }).name).toBe('Git Branch');
      expect(getWidgetDisplayMeta({ id: 'memory-usage', enabled: true }).name).toBe('RAM Usage');
    });

    it('strips emojis from custom or dirty widget names', () => {
      const customEmojiWidget = {
        id: 'custom-emoji',
        name: '⚡ Fast Ping 🚀',
        enabled: true,
        type: 'command',
      } as any;

      const meta = getWidgetDisplayMeta(customEmojiWidget);
      expect(meta.name).not.toMatch(/[\p{Extended_Pictographic}\u2600-\u27BF]/u);
      expect(meta.name).toBe('Fast Ping');
    });
  });

  describe('App TUI Interactive Integration', () => {
    async function createTestApp(customConfig?: Partial<any>) {
      const { render } = await import('ink');
      const { PassThrough } = await import('node:stream');
      const { App } = await import('../../src/index.js');
      const React = await import('react');

      const stdin = new PassThrough();
      (stdin as any).isTTY = true;
      (stdin as any).setRawMode = () => {};
      (stdin as any).ref = () => {};
      (stdin as any).unref = () => {};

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
              { id: 'quota', enabled: true },
            ],
          },
          minimal: {
            theme: 'minimal',
            separator: 'bullet',
            language: 'en',
            widgets: [{ id: 'model-name', enabled: true }],
          },
        },
        widgets: [
          { id: 'model-name', enabled: true },
          { id: 'quota', enabled: true },
        ],
        ...customConfig,
      };

      let currentConfig = baseConfig;

      const instance = render(
        React.createElement(App as any, {
          initialConfig: baseConfig,
          onConfigChange: (cfg: any) => {
            currentConfig = cfg;
          },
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
        },
      };
    }

    it('initializes App with all 29 standard widgets and reflects dynamic count', async () => {
      const app = await createTestApp();
      try {
        const widgets = app.getConfig().widgets;
        expect(widgets).toHaveLength(29);
        expect(widgets[0]!.id).toBe('model-name');
        expect(widgets[0]!.enabled).toBe(true);
        expect(widgets[1]!.id).toBe('quota');
        expect(widgets[1]!.enabled).toBe(true);

        const disabledWidgets = widgets.slice(2);
        expect(disabledWidgets).toHaveLength(27);
        expect(disabledWidgets.every(w => !w.enabled)).toBe(true);

        expect(app.getOutput()).toContain('Active Widgets (2/29)');
      } finally {
        app.cleanup();
      }
    });

    it('reorders active widgets with Shift+J / Shift+K and confines reordering to active set', async () => {
      const app = await createTestApp();
      try {
        // Initial order: 0: model-name, 1: quota
        expect(app.getConfig().widgets[0]!.id).toBe('model-name');
        expect(app.getConfig().widgets[1]!.id).toBe('quota');

        // Reorder DOWN: Shift+J or 'J' on index 0
        await app.sendKey('J');
        expect(app.getConfig().widgets[0]!.id).toBe('quota');
        expect(app.getConfig().widgets[1]!.id).toBe('model-name');

        // Cursor is now at index 1 (boundary of active set: activeCount=2).
        // Attempting to move DOWN past active boundary must be ignored!
        await app.sendKey('J');
        expect(app.getConfig().widgets[0]!.id).toBe('quota');
        expect(app.getConfig().widgets[1]!.id).toBe('model-name');

        // Reorder UP: Shift+K or 'K' on index 1
        await app.sendKey('K');
        expect(app.getConfig().widgets[0]!.id).toBe('model-name');
        expect(app.getConfig().widgets[1]!.id).toBe('quota');

        // Cursor is now at index 0. Attempting to move UP past index 0 must be ignored!
        await app.sendKey('K');
        expect(app.getConfig().widgets[0]!.id).toBe('model-name');
      } finally {
        app.cleanup();
      }
    });

    it('toggles inactive widget with Space: enables and moves to bottom of active set', async () => {
      const app = await createTestApp();
      try {
        // Cursor starts at 0. Navigate down to index 2 (first inactive widget)
        await app.sendKey('j');
        await app.sendKey('j');

        const initialInactiveId = app.getConfig().widgets[2]!.id;
        expect(app.getConfig().widgets[2]!.enabled).toBe(false);

        // Press Space to enable
        await app.sendKey(' ');

        // Active widgets should now be 3: model-name, quota, and initialInactiveId
        const widgets = app.getConfig().widgets;
        expect(widgets).toHaveLength(29);
        expect(widgets[0]!.id).toBe('model-name');
        expect(widgets[1]!.id).toBe('quota');
        expect(widgets[2]!.id).toBe(initialInactiveId);
        expect(widgets[2]!.enabled).toBe(true);

        expect(app.getOutput()).toContain('Active Widgets (3/29)');
      } finally {
        app.cleanup();
      }
    });

    it('toggles active widget with Space: disables and moves into inactive set', async () => {
      const app = await createTestApp();
      try {
        // Cursor is at index 0: 'model-name' (enabled)
        expect(app.getConfig().widgets[0]!.id).toBe('model-name');
        expect(app.getConfig().widgets[0]!.enabled).toBe(true);

        // Press Space to disable
        await app.sendKey(' ');

        const widgets = app.getConfig().widgets;
        expect(widgets).toHaveLength(29);
        // 'quota' should now be the only active widget at index 0
        expect(widgets[0]!.id).toBe('quota');
        expect(widgets[0]!.enabled).toBe(true);

        // 'model-name' should be in the inactive set (index >= 1)
        const modelIdx = widgets.findIndex(w => w.id === 'model-name');
        expect(modelIdx).toBeGreaterThanOrEqual(1);
        expect(widgets[modelIdx]!.enabled).toBe(false);

        expect(app.getOutput()).toContain('Active Widgets (1/29)');
      } finally {
        app.cleanup();
      }
    });

    it('applies preset with all 29 standard widgets and preset widgets enabled at top', async () => {
      const app = await createTestApp();
      try {
        // Open presets modal with 'p'
        await app.sendKey('p');
        // Navigate to 'minimal' preset (which only has 'model-name')
        await app.sendKey('j');
        // Commit with Enter
        await app.sendKey('\r');

        const widgets = app.getConfig().widgets;
        expect(widgets).toHaveLength(29);
        // Only model-name should be enabled at the top
        expect(widgets[0]!.id).toBe('model-name');
        expect(widgets[0]!.enabled).toBe(true);

        const disabledWidgets = widgets.slice(1);
        expect(disabledWidgets).toHaveLength(28);
        expect(disabledWidgets.every(w => !w.enabled)).toBe(true);

        expect(app.getOutput()).toContain('Active Widgets (1/29)');
      } finally {
        app.cleanup();
      }
    });
  });
});

