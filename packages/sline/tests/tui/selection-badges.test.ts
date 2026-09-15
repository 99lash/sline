import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import {
  getSelectionItemBadge,
  SelectionList,
  SeparatorModal,
  ThemeModal,
  PresetModal,
  LanguageModal,
  App
} from '../../src/index.js';

describe('Selection Badges & Separator Modal Cleanups', () => {
  describe('getSelectionItemBadge', () => {
    it('returns (active) in green when item is saved active and not hovered', () => {
      const badge = getSelectionItemBadge({ isSavedActive: true, isHovered: false });
      expect(badge).toEqual({ text: '(active)', color: '#5cdb6d' });
    });

    it('returns (active) in green when item is saved active and hovered', () => {
      const badge = getSelectionItemBadge({ isSavedActive: true, isHovered: true });
      expect(badge).toEqual({ text: '(active)', color: '#5cdb6d' });
    });

    it('returns (preview) in yellow when item is hovered but not saved active', () => {
      const badge = getSelectionItemBadge({ isSavedActive: false, isHovered: true });
      expect(badge).toEqual({ text: '(preview)', color: '#e5c07b' });
    });

    it('returns undefined when item is neither saved active nor hovered', () => {
      const badge = getSelectionItemBadge({ isSavedActive: false, isHovered: false });
      expect(badge).toBeUndefined();
    });
  });

  describe('SeparatorModal items cleanup', () => {
    it('ensures items in SeparatorModal have NO subtitle containing "Preview: Model"', () => {
      const config = {
        theme: 'antigravity-neon',
        language: 'en' as const,
        separator: 'bullet' as const,
        widgets: []
      };

      const el = SeparatorModal({ config, selectedIndex: 0 });
      expect(el).toBeDefined();
      expect(el.props.items).toBeDefined();
      expect(el.props.items.length).toBeGreaterThan(0);

      for (const item of el.props.items) {
        expect(item.subtitle).toBeUndefined();
        expect(item.subtitle ?? '').not.toContain('Preview: Model');
        expect(typeof item.title).toBe('string');
        expect(typeof item.active).toBe('boolean');
      }

      const activeItem = el.props.items.find((i: any) => i.id === 'bullet');
      expect(activeItem?.active).toBe(true);

      const inactiveItem = el.props.items.find((i: any) => i.id === 'pipe');
      expect(inactiveItem?.active).toBe(false);
    });
  });

  describe('SelectionList rendering with active vs preview badges', () => {
    it('renders (active) in green on saved item and (preview) in yellow on hovered item when cursor moves', () => {
      const items = [
        { id: 'item-1', title: 'Option 1', active: true },
        { id: 'item-2', title: 'Option 2', active: false },
        { id: 'item-3', title: 'Option 3', active: false }
      ];

      // 1. When selectedIndex is 0 (cursor on saved active item):
      // Option 1 is saved active and hovered -> (active) in green (#5cdb6d)
      // Option 2 and Option 3 are inactive and unhovered -> no badge
      const renderedAt0 = SelectionList({
        title: 'Select an Option',
        items,
        selectedIndex: 0
      });
      const serializedAt0 = JSON.stringify(renderedAt0);
      expect(serializedAt0).toContain('❯ Option 1');
      expect(serializedAt0).toContain('(active)');
      expect(serializedAt0).toContain('#5cdb6d');
      expect(serializedAt0).not.toContain('(preview)');
      expect(serializedAt0).not.toContain('#e5c07b');

      // 2. When selectedIndex moves to 1 (cursor on Option 2):
      // Option 1 is saved active (unhovered) -> (active) in green (#5cdb6d)
      // Option 2 is hovered (not saved active) -> (preview) in yellow (#e5c07b)
      // Option 3 is neither -> no badge
      const renderedAt1 = SelectionList({
        title: 'Select an Option',
        items,
        selectedIndex: 1
      });
      const serializedAt1 = JSON.stringify(renderedAt1);
      expect(serializedAt1).toContain('  Option 1');
      expect(serializedAt1).toContain('(active)');
      expect(serializedAt1).toContain('#5cdb6d');
      expect(serializedAt1).toContain('❯ Option 2');
      expect(serializedAt1).toContain('(preview)');
      expect(serializedAt1).toContain('#e5c07b');
    });
  });

  describe('App modal navigation: pinned (active) and moving (preview)', () => {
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
            separator: 'slant',
            language: 'en',
            widgets: [{ id: 'model-name', enabled: true }]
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

    it('pins (active) to saved theme while hovered theme displays (preview)', async () => {
      const app = await createTestApp({ theme: 'antigravity-neon' });
      try {
        // Open themes modal with 't'
        await app.sendKey('t');
        expect(app.getOutput()).toContain('Color Themes');
        // Initial selected item is the saved theme (antigravity-neon), so it has (active)
        expect(app.getOutput()).toContain('(active)');

        // Navigate down to preview catppuccin-mocha
        app.clearOutput();
        await app.sendKey('j');
        const outputAfterJ = app.getOutput();
        // Both (active) on original and (preview) on newly hovered must be visible
        expect(outputAfterJ).toContain('(active)');
        expect(outputAfterJ).toContain('(preview)');
        // Live preview at the top shows catppuccin-mocha
        expect(app.getConfig().theme).toBe('catppuccin-mocha');

        // Press Escape -> restores original theme antigravity-neon
        app.clearOutput();
        await app.sendKey('\x1b', 80);
        expect(app.getConfig().theme).toBe('antigravity-neon');
      } finally {
        app.cleanup();
      }
    });

    it('pins (active) to saved separator while hovered separator displays (preview)', async () => {
      const app = await createTestApp({ separator: 'pipe' });
      try {
        // Open separators modal with 'x'
        await app.sendKey('x');
        expect(app.getOutput()).toContain('Badge Separators');
        expect(app.getOutput()).toContain('(active)');

        // Navigate down to preview bullet
        app.clearOutput();
        await app.sendKey('j');
        const outputAfterJ = app.getOutput();
        expect(outputAfterJ).toContain('(active)');
        expect(outputAfterJ).toContain('(preview)');
        expect(app.getConfig().separator).toBe('bullet');

        // Press Enter -> commits separator as bullet
        app.clearOutput();
        await app.sendKey('\r');
        expect(app.getConfig().separator).toBe('bullet');
        expect(app.getOutput()).toContain('✓ Changed separator to "bullet"');
      } finally {
        app.cleanup();
      }
    });
  });
});
