import { describe, it, expect } from 'vitest';
import {
  computeDashboardLayout,
  renderPreviewBox,
  toggleWidget,
  inspectWidget,
  handlePromptInput,
  dispatchKey,
  createMockRunner,
  shouldRenderFullBanner,
  renderStatuslineSync,
  LivePreview
} from '../../src/index.js';

describe('TUI Components & Keybindings Unit Tests', () => {
  it('computes header branding display mode based on width', () => {
    expect(shouldRenderFullBanner(80)).toBe(true);
    expect(shouldRenderFullBanner(70)).toBe(true);
    expect(shouldRenderFullBanner(65)).toBe(false);
  });

  it('computes split-panel dashboard layout for wide and compact terminals', () => {
    const wide = computeDashboardLayout(120, 32);
    expect(wide.leftWidth).toBe(60);
    expect(wide.rightWidth).toBe(58);
    expect(wide.isCompact).toBe(false);

    const compact = computeDashboardLayout(75, 24);
    expect(compact.isCompact).toBe(true);
  });

  it('formats preview box with customizable separators', () => {
    const out1 = renderPreviewBox(['[ 🤖 Claude ]', '[ 🟢 86% ]'], '');
    expect(out1).toBe('[ 🤖 Claude ]  [ 🟢 86% ]');

    const out2 = renderPreviewBox(['[ 🤖 Claude ]', '[ 🟢 86% ]'], '│');
    expect(out2).toBe('[ 🤖 Claude ] │ [ 🟢 86% ]');
  });

  it('renders live statusline preview synchronously with config', () => {
    const config = {
      theme: 'default',
      language: 'en' as const,
      separator: 'pipe' as const,
      widgets: [
        { id: 'model-name', enabled: true },
        { id: 'context-used', enabled: true }
      ]
    };
    const rendered = renderStatuslineSync(config);
    expect(rendered).toContain('Gemini 3.5 Flash (High)');
    expect(rendered).toContain('42.0%');
    expect(LivePreview).toBeDefined();
  });

  it('toggles widget enabled status in list', () => {
    const list = [{ id: 'model-name', enabled: true }, { id: 'quota', enabled: false }];
    const toggled1 = toggleWidget(list, 'quota');
    expect(toggled1.find(w => w.id === 'quota')!.enabled).toBe(true);

    const toggled2 = toggleWidget(list, 'model-name');
    expect(toggled2.find(w => w.id === 'model-name')!.enabled).toBe(false);
  });

  it('inspects widget metadata properties', () => {
    const meta = inspectWidget('model-name');
    expect(meta.id).toBe('model-name');
    expect(meta.name).toBe('Model Badge');
    expect(meta.icon).toBe('🤖');
  });

  it('handles in-session !sline shell escape with 0 token consumption', () => {
    const escapeRes = handlePromptInput('!sline');
    expect(escapeRes.isEscape).toBe(true);
    expect(escapeRes.action).toBe('open_tui');
    expect(escapeRes.tokensCost).toBe(0);

    const promptRes = handlePromptInput('how to configure statusline');
    expect(promptRes.isEscape).toBe(false);
    expect(promptRes.action).toBe('send_to_llm');
    expect(promptRes.tokensCost).toBeGreaterThan(0);
  });

  it('dispatches keybindings state changes', () => {
    const state = { cursor: 1, activePane: 'left', toggled: false };
    const up = dispatchKey('up', state);
    expect(up.cursor).toBe(0);

    const down = dispatchKey('down', state);
    expect(down.cursor).toBe(2);

    const tab = dispatchKey('tab', state);
    expect(tab.activePane).toBe('right');

    const space = dispatchKey('space', state);
    expect(space.toggled).toBe(true);

    const quit = dispatchKey('q', state);
    expect(quit.shouldQuit).toBe(true);
  });

  it('initializes mock dev runner for pnpm dev:tui', () => {
    const runner = createMockRunner();
    expect(runner.mode).toBe('mock');
    expect(runner.terminalWidth).toBe(120);
    expect(runner.terminalHeight).toBe(32);
    expect(runner.isHotReloadEnabled).toBe(true);
    expect(runner.exitCleanly).toBe(true);
  });
});
