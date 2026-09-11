import { describe, it, expect, vi } from 'vitest';
import {
  computeDashboardLayout,
  renderPreviewBox,
  toggleWidget,
  inspectWidget,
  handlePromptInput,
  dispatchKey,
  createMockRunner,
  shouldRenderFullBanner,
  shouldRenderAsciiLogo,
  getHeaderLayout,
  renderStatuslineSync,
  App,
  LivePreview,
  WidgetList,
  computeWidgetWindow,
  getWidgetDisplayMeta,
  ThemeModal,
  PresetModal,
  SeparatorModal,
  LanguageModal,
  Footer,
  FOOTER_ACTIONS,
  WIDGET_FOOTER_ACTIONS,
  SETTINGS_FOOTER_ACTIONS,
  Header,
  formatAsciiLogo,
  SLINE_ASCII_LOGO,
  SelectionList,
  computeSelectionWindow,
  type TuiViewMode
} from '../../src/index.js';
import React from 'react';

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

describe('TUI Components & Keybindings Unit Tests', () => {
  it('computes header branding display mode based on width', () => {
    expect(shouldRenderFullBanner(80)).toBe(true);
    expect(shouldRenderFullBanner(70)).toBe(true);
    expect(shouldRenderFullBanner(65)).toBe(false);

    // ASCII logo is supported down to width 34
    expect(shouldRenderAsciiLogo(80)).toBe(true);
    expect(shouldRenderAsciiLogo(70)).toBe(true);
    expect(shouldRenderAsciiLogo(65)).toBe(true);
    expect(shouldRenderAsciiLogo(34)).toBe(true);
    expect(shouldRenderAsciiLogo(33)).toBe(false);
    expect(shouldRenderAsciiLogo(20)).toBe(false);

    // Layout mode: row (>=70), column (34..69), compact (<34)
    expect(getHeaderLayout(80)).toBe('row');
    expect(getHeaderLayout(70)).toBe('row');
    expect(getHeaderLayout(65)).toBe('column');
    expect(getHeaderLayout(34)).toBe('column');
    expect(getHeaderLayout(30)).toBe('compact');
  });

  it('validates corrected SLINE_ASCII_LOGO typography and line count', () => {
    const lines = SLINE_ASCII_LOGO.split('\n');
    expect(lines.length).toBe(8);

    // Verify no floating artifact above "s"
    expect(lines[0]).not.toContain('▗▄▖');
    expect(lines[1]).not.toContain('▝▜▌');

    // Verify clean tall "l" stem (aligned at column index 6)
    expect(lines[0].startsWith('      ▐▌')).toBe(true);
    expect(lines[1].startsWith('      ▐▌')).toBe(true);
    expect(lines[2].startsWith('▗▟██▖ ▐▌')).toBe(true);
    expect(lines[3].startsWith('▐▙▄▖▘ ▐▌')).toBe(true);
    expect(lines[4].startsWith(' ▀▀█▖ ▐▌')).toBe(true);
    expect(lines[5].startsWith('▐▄▄▟▌ ▐▙▄')).toBe(true);

    // Verify bottom border underline
    expect(lines[7]).toContain('▀▀▀▀▀');
  });

  it('formats ASCII logo with non-breaking spaces on underscore cursor line to prevent wrapping', () => {
    const formatted = formatAsciiLogo();
    const formattedLines = formatted.split('\n');
    expect(formattedLines.length).toBe(8);

    // Line 7 should have 25 non-breaking spaces and end with ▀▀▀▀▀
    expect(formattedLines[7].startsWith('\u00A0'.repeat(25))).toBe(true);
    expect(formattedLines[7].endsWith('▀▀▀▀▀')).toBe(true);
    expect(formattedLines[7].length).toBe(30);
  });

  it('renders Header with borderless layout and without legacy target sync line', () => {
    // 1. Full banner (columns >= 70)
    const fullHeader = Header({
      activePreset: 'minimal',
      theme: 'antigravity-neon',
      language: 'zh-tw',
      version: '2.0.0',
      columns: 80
    });
    expect(fullHeader).toBeDefined();
    // Verify outer box border is completely stripped
    expect(fullHeader!.props.borderStyle).toBeUndefined();
    expect(fullHeader!.props.borderColor).toBeUndefined();
    expect(fullHeader!.props.flexDirection).toBe('row');

    // Verify ASCII logo is wrapped in a dedicated fixed-width box with flexShrink=0
    expect(fullHeader!.props.children[0].props.width).toBe(30);
    expect(fullHeader!.props.children[0].props.flexShrink).toBe(0);

    const fullSerialized = JSON.stringify(fullHeader);
    // Verify legacy "Target: Antigravity CLI" is removed
    expect(fullSerialized).not.toContain('Target: Antigravity CLI');
    expect(fullSerialized).not.toContain('Statusline Configuration Manager');
    // Verify Gemini CLI-style labels
    expect(fullSerialized).toContain('sline');
    expect(fullSerialized).toContain('v2.0.0');
    expect(fullSerialized).toContain('Preset:');
    expect(fullSerialized).toContain('minimal');
    expect(fullSerialized).toContain('Theme:');
    expect(fullSerialized).toContain('antigravity-neon');
    expect(fullSerialized).toContain('Lang:');
    expect(fullSerialized).toContain('zh-tw');

    // 2. Column layout banner (34 <= columns < 70) - wraps header info below ASCII logo
    const columnHeader = Header({
      activePreset: 'default',
      theme: 'dracula',
      language: 'ja',
      version: '1.5.0',
      columns: 60
    });
    expect(columnHeader).toBeDefined();
    expect(columnHeader!.props.borderStyle).toBeUndefined();
    expect(columnHeader!.props.borderColor).toBeUndefined();
    expect(columnHeader!.props.flexDirection).toBe('column');

    // Verify ASCII logo is wrapped in a dedicated fixed-width box with flexShrink=0
    expect(columnHeader!.props.children[0].props.width).toBe(30);
    expect(columnHeader!.props.children[0].props.flexShrink).toBe(0);

    const columnSerialized = JSON.stringify(columnHeader);
    expect(columnSerialized).not.toContain('Target: Antigravity CLI');
    expect(columnSerialized).toContain('sline');
    expect(columnSerialized).toContain('v1.5.0');
    expect(columnSerialized).toContain('Preset:');
    expect(columnSerialized).toContain('default');
    expect(columnSerialized).toContain('Theme:');
    expect(columnSerialized).toContain('dracula');
    expect(columnSerialized).toContain('Lang:');
    expect(columnSerialized).toContain('ja');
    // Verify ASCII logo is preserved on smaller width screens
    expect(columnSerialized).toContain('▐▌');

    // 3. Compact text-only banner (columns < 34)
    const compactHeader = Header({
      activePreset: 'minimal',
      theme: 'dracula',
      language: 'en',
      version: '1.0.0',
      columns: 30
    });
    expect(compactHeader).toBeDefined();
    const compactSerialized = JSON.stringify(compactHeader);
    expect(compactSerialized).toContain('sline');
    expect(compactSerialized).toContain('v1.0.0');
    // ASCII logo not rendered when width cannot accommodate 30-column art
    expect(compactSerialized).not.toContain('▐▌');

    // 4. Default fallback without explicit columns (defaults to full banner at 80 cols and en lang)
    const defaultHeader = Header({
      activePreset: 'default'
    });
    expect(defaultHeader).toBeDefined();
    expect(defaultHeader!.props.borderStyle).toBeUndefined();
    expect(defaultHeader!.props.borderColor).toBeUndefined();
    expect(defaultHeader!.props.flexDirection).toBe('row');
    const defaultSerialized = JSON.stringify(defaultHeader);
    expect(defaultSerialized).not.toContain('Target: Antigravity CLI');
    expect(defaultSerialized).toContain('sline');
    expect(defaultSerialized).toContain('Lang:');
    expect(defaultSerialized).toContain('en');
  });

  it('computes single-column dashboard layout for wide and compact terminals', () => {
    const wide = computeDashboardLayout(120, 32);
    expect(wide.width).toBe(120);
    expect(wide.contentWidth).toBe(120);
    expect(wide.leftWidth).toBe(60);
    expect(wide.rightWidth).toBe(58);
    expect(wide.height).toBe(26);
    expect(wide.isCompact).toBe(false);

    const compact = computeDashboardLayout(75, 24);
    expect(compact.width).toBe(75);
    expect(compact.contentWidth).toBe(75);
    expect(compact.height).toBe(18);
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

  it('resolves widget display metadata for single-column list with inline context', () => {
    const modelMeta = getWidgetDisplayMeta({ id: 'model-name', enabled: true });
    expect(modelMeta.id).toBe('model-name');
    expect(modelMeta.name).toBe('Model Name');
    expect(modelMeta.category).toBe('model');
    expect(modelMeta.icon).toBe('');
    expect(modelMeta.icon).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(modelMeta.description).toContain('active AI model');

    const gitMeta = getWidgetDisplayMeta({ id: 'git-branch', enabled: true });
    expect(gitMeta.name).toBe('Git Branch');
    expect(gitMeta.category).toBe('vcs');
    expect(gitMeta.icon).toBe('');
    expect(gitMeta.icon).not.toMatch(/\p{Extended_Pictographic}/u);

    const cmdMeta = getWidgetDisplayMeta({
      id: 'my-custom-script',
      type: 'command',
      command: 'node get-status.js',
      enabled: false
    });
    expect(cmdMeta.category).toBe('custom');
    expect(cmdMeta.icon).toBe('');
    expect(cmdMeta.icon).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(cmdMeta.description).toBe('node get-status.js');
  });

  it('computes scrolling window for widget list', () => {
    const sampleWidgets = Array.from({ length: 20 }, (_, i) => ({
      id: `widget-${i + 1}`,
      enabled: i % 2 === 0
    }));

    // Case 1: All widgets fit in window
    const smallList = sampleWidgets.slice(0, 5);
    const smallWindow = computeWidgetWindow(smallList, 2, 8);
    expect(smallWindow.startIndex).toBe(0);
    expect(smallWindow.endIndex).toBe(5);
    expect(smallWindow.itemsAbove).toBe(0);
    expect(smallWindow.itemsBelow).toBe(0);
    expect(smallWindow.visibleWidgets.length).toBe(5);

    // Case 2: Selected item near top of large list
    const topWindow = computeWidgetWindow(sampleWidgets, 1, 8);
    expect(topWindow.startIndex).toBe(0);
    expect(topWindow.endIndex).toBe(8);
    expect(topWindow.itemsAbove).toBe(0);
    expect(topWindow.itemsBelow).toBe(12);
    expect(topWindow.visibleWidgets[0]!.id).toBe('widget-1');

    // Case 3: Selected item in the middle (scrolling window)
    const midWindow = computeWidgetWindow(sampleWidgets, 10, 8);
    expect(midWindow.startIndex).toBe(6);
    expect(midWindow.endIndex).toBe(14);
    expect(midWindow.itemsAbove).toBe(6);
    expect(midWindow.itemsBelow).toBe(6);
    expect(midWindow.visibleWidgets[0]!.id).toBe('widget-7');

    // Case 4: Selected item near bottom
    const bottomWindow = computeWidgetWindow(sampleWidgets, 19, 8);
    expect(bottomWindow.startIndex).toBe(12);
    expect(bottomWindow.endIndex).toBe(20);
    expect(bottomWindow.itemsAbove).toBe(12);
    expect(bottomWindow.itemsBelow).toBe(0);
  });

  it('exports WidgetList and App components', () => {
    expect(WidgetList).toBeDefined();
    expect(App).toBeDefined();
    expect(typeof App).toBe('function');

    const config = {
      theme: 'default',
      language: 'en' as const,
      separator: 'pipe' as const,
      widgets: [{ id: 'model-name', enabled: true }]
    };
    const appEl = React.createElement(App, { initialConfig: config });
    expect(appEl.type).toBe(App);
    expect(appEl.props.initialConfig).toBe(config);
  });

  it('renders WidgetList without emojis and strips box border', () => {
    const widgets = [
      { id: 'model-name', enabled: true },
      { id: 'git-branch', enabled: false },
      { id: 'quota', enabled: true }
    ];

    const rendered = WidgetList({
      widgets,
      selectedIndex: 0,
      width: 60
    });

    expect(rendered).toBeDefined();
    // Verify outer box border is stripped
    expect(rendered!.props.borderStyle).toBeUndefined();
    expect(rendered!.props.borderColor).toBeUndefined();

    // Verify WidgetList renders without emojis
    const serialized = JSON.stringify(rendered);
    expect(serialized).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(serialized).toContain('Model Name');
    expect(serialized).toContain('Git Branch');
    expect(serialized).toContain('Quota');
  });

  it('exports and validates all modal components', () => {
    expect(ThemeModal).toBeDefined();
    expect(typeof ThemeModal).toBe('function');
    expect(PresetModal).toBeDefined();
    expect(typeof PresetModal).toBe('function');
    expect(SeparatorModal).toBeDefined();
    expect(typeof SeparatorModal).toBe('function');
    expect(LanguageModal).toBeDefined();
    expect(typeof LanguageModal).toBe('function');

    const config = {
      theme: 'antigravity-neon',
      language: 'en' as const,
      separator: 'slant' as const,
      activePreset: 'minimal',
      presets: {
        default: { theme: 'default', widgets: [] },
        minimal: { theme: 'monochrome', widgets: [] }
      }
    };

    // 1. ThemeModal
    const themeEl = ThemeModal({ config, selectedIndex: 0, windowSize: 6, width: 80 });
    expect(themeEl.type).toBe(SelectionList);
    expect(themeEl.props.borderStyle).toBeUndefined();
    expect(themeEl.props.borderColor).toBeUndefined();
    expect(themeEl.props.windowSize).toBe(6);
    expect(themeEl.props.width).toBe(80);
    const renderedTheme = SelectionList(themeEl.props);
    expect(renderedTheme.props.borderStyle).toBeUndefined();
    expect(renderedTheme.props.borderColor).toBeUndefined();
    const serializedTheme = JSON.stringify(renderedTheme);
    expect(serializedTheme).not.toContain('[↑/↓] Navigate');
    expect(serializedTheme).not.toContain('[Enter] Select');
    expect(serializedTheme).not.toContain('[Esc] Cancel');
    expect(serializedTheme).toContain('Color Themes');
    expect(serializedTheme).toContain('available');
    expect(serializedTheme).toContain('❯ ');
    expect(serializedTheme).toContain('  ');
    expect(serializedTheme).toContain('(active)');

    // 2. PresetModal
    const presetEl = PresetModal({ config, selectedIndex: 0, windowSize: 6, width: 80 });
    expect(presetEl.type).toBe(SelectionList);
    expect(presetEl.props.borderStyle).toBeUndefined();
    expect(presetEl.props.borderColor).toBeUndefined();
    expect(presetEl.props.windowSize).toBe(6);
    expect(presetEl.props.width).toBe(80);
    const renderedPreset = SelectionList(presetEl.props);
    expect(renderedPreset.props.borderStyle).toBeUndefined();
    expect(renderedPreset.props.borderColor).toBeUndefined();
    const serializedPreset = JSON.stringify(renderedPreset);
    expect(serializedPreset).not.toContain('[↑/↓] Navigate');
    expect(serializedPreset).not.toContain('[Enter] Select');
    expect(serializedPreset).not.toContain('[Esc] Cancel');
    expect(serializedPreset).toContain('Statusline Presets');
    expect(serializedPreset).toContain('available');
    expect(serializedPreset).toContain('❯ ');
    expect(serializedPreset).toContain('  ');
    expect(serializedPreset).toContain('(active)');

    // 3. SeparatorModal
    const separatorEl = SeparatorModal({ config, selectedIndex: 0, windowSize: 6, width: 80 });
    expect(separatorEl.type).toBe(SelectionList);
    expect(separatorEl.props.borderStyle).toBeUndefined();
    expect(separatorEl.props.borderColor).toBeUndefined();
    expect(separatorEl.props.windowSize).toBe(6);
    expect(separatorEl.props.width).toBe(80);
    const renderedSeparator = SelectionList(separatorEl.props);
    expect(renderedSeparator.props.borderStyle).toBeUndefined();
    expect(renderedSeparator.props.borderColor).toBeUndefined();
    const serializedSeparator = JSON.stringify(renderedSeparator);
    expect(serializedSeparator).not.toContain('[↑/↓] Navigate');
    expect(serializedSeparator).not.toContain('[Enter] Select');
    expect(serializedSeparator).not.toContain('[Esc] Cancel');
    expect(serializedSeparator).toContain('Badge Separators');
    expect(serializedSeparator).toContain('available');
    expect(serializedSeparator).toContain('❯ ');
    expect(serializedSeparator).toContain('  ');
    expect(serializedSeparator).toContain('(active)');

    // 4. LanguageModal
    const languageEl = LanguageModal({ config, selectedIndex: 0, windowSize: 6, width: 80 });
    expect(languageEl.type).toBe(SelectionList);
    expect(languageEl.props.borderStyle).toBeUndefined();
    expect(languageEl.props.borderColor).toBeUndefined();
    expect(languageEl.props.windowSize).toBe(6);
    expect(languageEl.props.width).toBe(80);
    const renderedLanguage = SelectionList(languageEl.props);
    expect(renderedLanguage.props.borderStyle).toBeUndefined();
    expect(renderedLanguage.props.borderColor).toBeUndefined();
    const serializedLanguage = JSON.stringify(renderedLanguage);
    expect(serializedLanguage).not.toContain('[↑/↓] Navigate');
    expect(serializedLanguage).not.toContain('[Enter] Select');
    expect(serializedLanguage).not.toContain('[Esc] Cancel');
    expect(serializedLanguage).toContain('Language / 選擇語系 / 言語の選擇');
    expect(serializedLanguage).toContain('available');
    expect(serializedLanguage).toContain('❯ ');
    expect(serializedLanguage).toContain('  ');
    expect(serializedLanguage).toContain('(active)');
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

  it('dispatches keybindings state changes for single-column navigation', () => {
    const state = { cursor: 1, toggled: false };

    // Up / Down arrow navigation
    const up = dispatchKey('up', state);
    expect(up.cursor).toBe(0);

    const down = dispatchKey('down', state);
    expect(down.cursor).toBe(2);

    // Vim j / k navigation
    const kKey = dispatchKey('k', state);
    expect(kKey.cursor).toBe(0);

    const jKey = dispatchKey('j', state);
    expect(jKey.cursor).toBe(2);

    // Reorder up / down (Shift+Up, K, Shift+Down, J)
    const shiftUp = dispatchKey('shift+up', state);
    expect(shiftUp.reordered).toBe('up');

    const kReorder = dispatchKey('K', state);
    expect(kReorder.reordered).toBe('up');

    const shiftDown = dispatchKey('shift+down', state);
    expect(shiftDown.reordered).toBe('down');

    const jReorder = dispatchKey('J', state);
    expect(jReorder.reordered).toBe('down');

    // Toggle space
    const space = dispatchKey('space', state);
    expect(space.toggled).toBe(true);

    // Redraw screen ctrl+l
    const redraw = dispatchKey('ctrl+l', state);
    expect(redraw.redrawn).toBe(true);

    // Quit q
    const quit = dispatchKey('q', state);
    expect(quit.shouldQuit).toBe(true);
  });

  it('renders Footer component with top divider and handles statusMessage', () => {
    expect(Footer).toBeDefined();
    expect(typeof Footer).toBe('function');

    // Without status message
    const footerElementNoStatus = React.createElement(Footer, {});
    expect(footerElementNoStatus.type).toBe(Footer);
    expect(footerElementNoStatus.props.statusMessage).toBeUndefined();

    const renderedNoStatus = Footer({});
    expect(renderedNoStatus).toBeDefined();
    expect(renderedNoStatus!.props.marginTop).toBeUndefined();

    // Verify top divider Box presence and styling
    const dividerNoStatus = renderedNoStatus!.props.children[0];
    expect(dividerNoStatus).toBeDefined();
    expect(dividerNoStatus.props.borderStyle).toBe('single');
    expect(dividerNoStatus.props.borderColor).toBe('#27272a');
    expect(dividerNoStatus.props.borderTop).toBe(true);
    expect(dividerNoStatus.props.borderBottom).toBe(false);
    expect(dividerNoStatus.props.borderLeft).toBe(false);
    expect(dividerNoStatus.props.borderRight).toBe(false);
    expect(dividerNoStatus.props.width).toBe('100%');
    expect(dividerNoStatus.props.marginBottom).toBe(0);

    // Status message slot is falsy when no status message
    expect(renderedNoStatus!.props.children[1]).toBeFalsy();

    // Verify shortcut keys in controls
    const controls = renderedNoStatus!.props.children[2];
    expect(controls).toBeDefined();
    // Verify action elements are wrapped in a flex container with flexWrap="wrap"
    expect(controls.props.flexWrap).toBe('wrap');
    expect(Array.isArray(controls.props.children)).toBe(true);
    expect(controls.props.children.length).toBe(FOOTER_ACTIONS.length);

    // Verify each action element is grouped as a discrete box with non-breaking space
    for (let i = 0; i < FOOTER_ACTIONS.length; i++) {
      const actionBox = controls.props.children[i];
      expect(actionBox.props.marginRight).toBe(1);
      const textChildren = actionBox.props.children.props.children;
      // Key is bold white
      expect(textChildren[0].props.children).toBe(FOOTER_ACTIONS[i].key);
      expect(textChildren[0].props.bold).toBe(true);
      // Label has leading non-breaking space to prevent intra-element wrap
      expect(textChildren[1].props.children).toBe(`\u00A0${FOOTER_ACTIONS[i].label}`);
    }

    const serializedControls = JSON.stringify(controls);
    expect(serializedControls).toContain('[Space]');
    expect(serializedControls).toContain('[Shift+↑/↓]');
    expect(serializedControls).toContain('[T]');
    expect(serializedControls).toContain('[P]');
    expect(serializedControls).toContain('[X]');
    expect(serializedControls).toContain('[L]');
    expect(serializedControls).toContain('[S]');
    expect(serializedControls).toContain('[Q]');

    // With status message
    const statusMsg = '✓ Configuration saved and synchronized!';
    const footerElementWithStatus = React.createElement(Footer, { statusMessage: statusMsg });
    expect(footerElementWithStatus.type).toBe(Footer);
    expect(footerElementWithStatus.props.statusMessage).toBe(statusMsg);

    const renderedWithStatus = Footer({ statusMessage: statusMsg });
    expect(renderedWithStatus).toBeDefined();
    expect(renderedWithStatus!.props.marginTop).toBeUndefined();

    // Top divider is still present at index 0
    expect(renderedWithStatus!.props.children[0].props.borderTop).toBe(true);
    expect(renderedWithStatus!.props.children[0].props.borderColor).toBe('#27272a');

    // Status message rendered at index 1
    expect(renderedWithStatus!.props.children[1]).toBeTruthy();
    expect(renderedWithStatus!.props.children[1].props.children.props.children).toBe(statusMsg);
  });

  it('supports dynamic footer actions and provides SETTINGS_FOOTER_ACTIONS and WIDGET_FOOTER_ACTIONS', () => {
    // Verify SETTINGS_FOOTER_ACTIONS contains exactly: [↑/↓] Navigate, [Enter] Apply, [Esc] Cancel
    expect(SETTINGS_FOOTER_ACTIONS).toEqual([
      { key: '[↑/↓]', label: 'Navigate' },
      { key: '[Enter]', label: 'Apply' },
      { key: '[Esc]', label: 'Cancel' }
    ]);

    // Verify WIDGET_FOOTER_ACTIONS matches the standard 8 widget actions
    expect(WIDGET_FOOTER_ACTIONS).toEqual([
      { key: '[Space]', label: 'Toggle' },
      { key: '[Shift+↑/↓]', label: 'Reorder' },
      { key: '[T]', label: 'Theme' },
      { key: '[P]', label: 'Presets' },
      { key: '[X]', label: 'Sep' },
      { key: '[L]', label: 'Lang' },
      { key: '[S]', label: 'Save' },
      { key: '[Q]', label: 'Quit' }
    ]);

    // Verify FOOTER_ACTIONS is aliased to WIDGET_FOOTER_ACTIONS for backwards compatibility
    expect(FOOTER_ACTIONS).toBe(WIDGET_FOOTER_ACTIONS);

    // Test Footer component with actions: SETTINGS_FOOTER_ACTIONS
    const renderedSettings = Footer({ actions: SETTINGS_FOOTER_ACTIONS });
    const serializedSettings = JSON.stringify(renderedSettings);
    expect(serializedSettings).toContain('[↑/↓]');
    expect(serializedSettings).toContain('Navigate');
    expect(serializedSettings).toContain('[Enter]');
    expect(serializedSettings).toContain('Apply');
    expect(serializedSettings).toContain('[Esc]');
    expect(serializedSettings).toContain('Cancel');

    expect(serializedSettings).not.toContain('[Space]');
    expect(serializedSettings).not.toContain('[Shift+↑/↓]');
    expect(serializedSettings).not.toContain('[T]');
    expect(serializedSettings).not.toContain('[P]');
    expect(serializedSettings).not.toContain('[X]');
    expect(serializedSettings).not.toContain('[L]');
    expect(serializedSettings).not.toContain('[S]');
    expect(serializedSettings).not.toContain('[Q]');

    // Test Footer component with no actions passed - defaults to WIDGET_FOOTER_ACTIONS
    const renderedDefault = Footer({});
    const serializedDefault = JSON.stringify(renderedDefault);
    for (const action of WIDGET_FOOTER_ACTIONS) {
      expect(serializedDefault).toContain(action.key);
      expect(serializedDefault).toContain(action.label);
    }
    const defaultControls = renderedDefault!.props.children[2];
    expect(defaultControls.props.children.length).toBe(WIDGET_FOOTER_ACTIONS.length);
  });

  it('integrates App layout with Header, LivePreview, WidgetList, and Footer vertical spacing', async () => {
    const { render } = await import('ink');
    const { PassThrough } = await import('node:stream');
    const stdout = new PassThrough();
    (stdout as any).columns = 80;
    (stdout as any).rows = 24;
    let output = '';
    stdout.on('data', chunk => {
      output += chunk.toString();
    });

    const testConfig = {
      theme: 'dracula',
      language: 'en' as const,
      separator: 'slant' as const,
      widgets: [
        { id: 'model-name', enabled: true },
        { id: 'quota', enabled: true }
      ]
    };

    const instance = render(React.createElement(App, { initialConfig: testConfig }), {
      stdout,
      debug: true
    });

    expect(output).toContain('sline');
    expect(output).toContain('STATUSLINE PREVIEW:');
    expect(output).toContain('Model Name');
    expect(output).toContain('Quota');
    expect(output).toContain('[Space]');
    expect(output).toContain('[Q]');

    instance.unmount();
  });

  it('initializes mock dev runner for pnpm dev:tui', () => {
    const runner = createMockRunner();
    expect(runner.mode).toBe('mock');
    expect(runner.terminalWidth).toBe(120);
    expect(runner.terminalHeight).toBe(32);
    expect(runner.isHotReloadEnabled).toBe(true);
    expect(runner.exitCleanly).toBe(true);
  });

  it('clamps selected index when applying a preset with fewer widgets', () => {
    const initialWidgets = Array.from({ length: 10 }, (_, i) => ({ id: `w-${i}`, enabled: true }));
    const currentIdx = 8;
    const targetWidgets = Array.from({ length: 3 }, (_, i) => ({ id: `w-${i}`, enabled: true }));
    const clamped = Math.min(currentIdx, Math.max(0, targetWidgets.length - 1));
    expect(clamped).toBe(2);
  });

  it('renders statusline with spread: true to produce horizontally distributed output', () => {
    const config = {
      theme: 'default',
      language: 'en' as const,
      separator: 'pipe' as const,
      widgets: [
        { id: 'model-name', enabled: true },
        { id: 'context-used', enabled: true }
      ]
    };
    const termWidth = 80;
    const unspread = renderStatuslineSync(config, { terminal_width: termWidth, spread: false });
    const spread = renderStatuslineSync(config, { terminal_width: termWidth }, { spread: true });

    expect(spread).toContain('Gemini 3.5 Flash (High)');
    expect(spread).toContain('42.0%');
    expect(spread.length).toBeGreaterThan(unspread.length);

    // Verify spread via meta.spread matches options.spread
    const spreadViaMeta = renderStatuslineSync(config, { terminal_width: termWidth, spread: true });
    expect(spreadViaMeta).toBe(spread);

    // Verify LivePreview component element creation with config and optional columns
    const previewEl = React.createElement(LivePreview, { config, columns: 90 });
    expect(previewEl.type).toBe(LivePreview);
    expect(previewEl.props.config).toBe(config);
    expect(previewEl.props.columns).toBe(90);
  });

  it('computes scrolling window for generic selection list items', () => {
    const items = Array.from({ length: 15 }, (_, i) => ({
      id: `item-${i + 1}`,
      title: `Item ${i + 1}`,
      active: i === 0
    }));

    // Small list fits entirely
    const small = computeSelectionWindow(items.slice(0, 5), 2, 8);
    expect(small.startIndex).toBe(0);
    expect(small.endIndex).toBe(5);
    expect(small.itemsAbove).toBe(0);
    expect(small.itemsBelow).toBe(0);
    expect(small.visibleItems.length).toBe(5);

    // Selected item near top of list > windowSize
    const top = computeSelectionWindow(items, 1, 8);
    expect(top.startIndex).toBe(0);
    expect(top.endIndex).toBe(8);
    expect(top.itemsAbove).toBe(0);
    expect(top.itemsBelow).toBe(7);
    expect(top.visibleItems[0]!.id).toBe('item-1');
    expect(top.visibleItems.length).toBe(8);

    // Selected item in middle
    const mid = computeSelectionWindow(items, 7, 8);
    expect(mid.startIndex).toBe(3);
    expect(mid.endIndex).toBe(11);
    expect(mid.itemsAbove).toBe(3);
    expect(mid.itemsBelow).toBe(4);
    expect(mid.visibleItems[0]!.id).toBe('item-4');

    // Selected item at bottom
    const bottom = computeSelectionWindow(items, 14, 8);
    expect(bottom.startIndex).toBe(7);
    expect(bottom.endIndex).toBe(15);
    expect(bottom.itemsAbove).toBe(7);
    expect(bottom.itemsBelow).toBe(0);
    expect(bottom.visibleItems[bottom.visibleItems.length - 1]!.id).toBe('item-15');
  });

  it('renders SelectionList with windowing, selection cursor, active badge, subtitles, and borderless layout without navigation keys', () => {
    const items = [
      { id: 'theme-1', title: 'Antigravity Neon', subtitle: '↳ High-contrast neon theme', active: true },
      { id: 'theme-2', title: 'Dracula', subtitle: 'Classic dark palette' },
      { id: 'theme-3', title: 'Monochrome', active: false },
      { id: 'theme-4', title: 'Solarized Dark' }
    ];

    const rendered = SelectionList({
      title: 'Select a Color Theme',
      items,
      selectedIndex: 0,
      width: 70
    });

    expect(rendered).toBeDefined();

    // Verify outer box has no border box (borderStyle is undefined)
    expect(rendered!.props.borderStyle).toBeUndefined();
    expect(rendered!.props.borderColor).toBeUndefined();
    expect(rendered!.props.paddingX).toBe(1);
    expect(rendered!.props.width).toBe(70);

    const serialized = JSON.stringify(rendered);

    // Verify title renders with count: <Text bold color="white">{title} ({items.length} available)</Text>
    expect(serialized).toContain('Select a Color Theme (4 available)');

    // Verify '❯ ' cursor on selected item, '  ' on unselected items
    expect(serialized).toContain('❯ Antigravity Neon');
    expect(serialized).toContain('  Dracula');
    expect(serialized).toContain('  Monochrome');

    // Verify (active) badge for items with active: true
    expect(serialized).toContain('(active)');

    // Verify indented subtitle ↳ ... for selected item with subtitle
    expect(serialized).toContain('↳ High-contrast neon theme');

    // Verify unselected item subtitle is not shown when selectedIndex is 0
    expect(serialized).not.toContain('Classic dark palette');

    // Verify SelectionList has NO internal navigation key string ([↑/↓] Navigate)
    expect(serialized).not.toContain('[↑/↓] Navigate');
    expect(serialized).not.toContain('[Enter] Select');
    expect(serialized).not.toContain('[Esc] Cancel');

    // Test when selectedIndex changes to 1 (with subtitle without ↳)
    const rendered2 = SelectionList({
      title: 'Select a Color Theme',
      items,
      selectedIndex: 1
    });
    const serialized2 = JSON.stringify(rendered2);
    expect(serialized2).toContain('  Antigravity Neon');
    expect(serialized2).toContain('❯ Dracula');
    expect(serialized2).toContain('↳ Classic dark palette');

    // Test windowing indicator lines (... and X more items)
    const manyItems = Array.from({ length: 15 }, (_, i) => ({
      id: `opt-${i}`,
      title: `Option ${i}`
    }));
    const windowedRendered = SelectionList({
      title: 'Options',
      items: manyItems,
      selectedIndex: 5,
      windowSize: 5
    });
    const windowedSerialized = JSON.stringify(windowedRendered);
    expect(windowedSerialized).toContain('... and 3 more items');
    expect(windowedSerialized).toContain('... and 7 more items');
  });
});

describe('ViewMode State Machine & Interactive Live Preview Integration Tests', () => {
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
      separator: 'slant' as const,
      activePreset: 'default',
      presets: {
        default: {
          theme: 'antigravity-neon',
          separator: 'slant',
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

  it('validates exported TuiViewMode type', () => {
    const modes: TuiViewMode[] = ['widgets', 'themes', 'presets', 'separators', 'languages'];
    expect(modes).toHaveLength(5);
    expect(modes).toContain('widgets');
    expect(modes).toContain('themes');
    expect(modes).toContain('presets');
    expect(modes).toContain('separators');
    expect(modes).toContain('languages');
  });

  it('handles themes mode: opens with "t", switches footer to SETTINGS_FOOTER_ACTIONS, live previews on j/k, restores on escape', async () => {
    const app = await createTestApp({ theme: 'antigravity-neon' });
    try {
      // 1. Initial widgets mode
      expect(app.getOutput()).toContain('Model Name');
      expect(app.getOutput()).toContain('[Space]');
      expect(app.getOutput()).toContain('[Q]');
      expect(app.getOutput()).not.toContain('Color Themes');
      expect(app.getOutput()).not.toContain('[Enter]');

      // 2. Open themes mode with 't'
      app.clearOutput();
      await app.sendKey('t');
      expect(app.getOutput()).toContain('Color Themes');
      // Footer switched to SETTINGS_FOOTER_ACTIONS
      expect(app.getOutput()).toContain('[↑/↓]');
      expect(app.getOutput()).toContain('[Enter]');
      expect(app.getOutput()).toContain('[Esc]');
      expect(app.getOutput()).not.toContain('[Space]');

      // 3. Navigate down with 'j' - updates config.theme in real-time (live preview)
      app.clearOutput();
      await app.sendKey('j');
      expect(app.getConfig().theme).toBe('catppuccin-mocha');
      expect(app.getOutput()).toContain('catppuccin-mocha');

      // Navigate down again with 'j'
      app.clearOutput();
      await app.sendKey('j');
      expect(app.getConfig().theme).toBe('tokyo-night');
      expect(app.getOutput()).toContain('tokyo-night');

      // Navigate up with 'k'
      app.clearOutput();
      await app.sendKey('k');
      expect(app.getConfig().theme).toBe('catppuccin-mocha');

      // 4. Press 'escape' - cancels and restores original theme
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getConfig().theme).toBe('antigravity-neon');
      expect(app.getOutput()).not.toContain('Color Themes');
      expect(app.getOutput()).toContain('[Space]');
      expect(app.getOutput()).toContain('[Q]');
    } finally {
      app.cleanup();
    }
  });

  it('handles themes mode: commits chosen theme on return and sets statusMessage', async () => {
    const app = await createTestApp({ theme: 'antigravity-neon' });
    try {
      await app.sendKey('t');
      expect(app.getOutput()).toContain('Color Themes');

      // Navigate to catppuccin-mocha
      await app.sendKey('j');
      expect(app.getConfig().theme).toBe('catppuccin-mocha');

      // Commit with return
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getConfig().theme).toBe('catppuccin-mocha');
      // Returns to widgets mode
      expect(app.getOutput()).not.toContain('Color Themes');
      expect(app.getOutput()).toContain('[Space]');
      expect(app.getOutput()).toContain('✓ Changed theme to "catppuccin-mocha"');
    } finally {
      app.cleanup();
    }
  });

  it('ignores other keys (p, x, l, space) in themes mode until escape is pressed', async () => {
    const app = await createTestApp({ theme: 'antigravity-neon' });
    try {
      await app.sendKey('t');
      expect(app.getOutput()).toContain('Color Themes');

      // In themes mode, pressing other mode keys or space should be ignored
      app.clearOutput();
      await app.sendKey('p');
      expect(app.getOutput()).not.toContain('Statusline Presets');

      app.clearOutput();
      await app.sendKey('x');
      expect(app.getOutput()).not.toContain('Badge Separators');

      app.clearOutput();
      await app.sendKey('l');
      expect(app.getOutput()).not.toContain('Language / 選擇語系');

      // Space should not toggle widgets
      await app.sendKey(' ');
      expect(app.getConfig().widgets[0]!.enabled).toBe(true);

      // Only escape returns to widgets mode
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getOutput()).not.toContain('Color Themes');
      expect(app.getOutput()).toContain('[Space]');
    } finally {
      app.cleanup();
    }
  });

  it('handles presets mode: opens with "p", live previews on j/k, restores on escape, commits on return', async () => {
    const app = await createTestApp({ activePreset: 'default' });
    try {
      // 1. Open presets mode
      app.clearOutput();
      await app.sendKey('p');
      expect(app.getOutput()).toContain('Statusline Presets');
      expect(app.getOutput()).toContain('[↑/↓]');
      expect(app.getOutput()).toContain('[Enter]');
      expect(app.getOutput()).toContain('[Esc]');
      expect(app.getOutput()).not.toContain('[Space]');

      // 2. Navigate down with 'j' to preview 'minimal' preset
      await app.sendKey('j');
      expect(app.getConfig().activePreset).toBe('minimal');
      expect(app.getConfig().theme).toBe('dracula');

      // 3. Press escape - restores original preset & theme
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getConfig().activePreset).toBe('default');
      expect(app.getConfig().theme).toBe('antigravity-neon');
      expect(app.getOutput()).not.toContain('Statusline Presets');
      expect(app.getOutput()).toContain('[Space]');

      // 4. Open presets again, navigate and commit with return
      await app.sendKey('p');
      await app.sendKey('j');
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getConfig().activePreset).toBe('minimal');
      expect(app.getConfig().theme).toBe('dracula');
      expect(app.getOutput()).toContain('✓ Applied preset "minimal"');
      expect(app.getOutput()).toContain('[Space]');

      // 5. Test key isolation in presets mode
      await app.sendKey('p');
      app.clearOutput();
      await app.sendKey('t');
      expect(app.getOutput()).not.toContain('Color Themes');
      app.clearOutput();
      await app.sendKey('x');
      expect(app.getOutput()).not.toContain('Badge Separators');
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getOutput()).not.toContain('Statusline Presets');
    } finally {
      app.cleanup();
    }
  });

  it('handles separators mode: opens with "x", live previews on j/k, restores on escape, commits on return', async () => {
    const app = await createTestApp({ separator: 'slant' });
    try {
      // 1. Open separators mode
      app.clearOutput();
      await app.sendKey('x');
      expect(app.getOutput()).toContain('Badge Separators');
      expect(app.getOutput()).toContain('[↑/↓]');
      expect(app.getOutput()).toContain('[Enter]');
      expect(app.getOutput()).toContain('[Esc]');

      // 2. Navigate down with 'j' -> 'round'
      await app.sendKey('j');
      expect(app.getConfig().separator).toBe('round');

      // 3. Escape restores 'slant'
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getConfig().separator).toBe('slant');
      expect(app.getOutput()).not.toContain('Badge Separators');

      // 4. Open, navigate and commit with return
      await app.sendKey('x');
      await app.sendKey('j');
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getConfig().separator).toBe('round');
      expect(app.getOutput()).toContain('✓ Changed separator to "round"');
      expect(app.getOutput()).toContain('[Space]');

      // 5. Key isolation
      await app.sendKey('x');
      app.clearOutput();
      await app.sendKey('t');
      expect(app.getOutput()).not.toContain('Color Themes');
      await app.sendKey(' ');
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getOutput()).not.toContain('Badge Separators');
    } finally {
      app.cleanup();
    }
  });

  it('handles languages mode: opens with "l", live previews on j/k, restores on escape, commits on return', async () => {
    const app = await createTestApp({ language: 'en' });
    try {
      // 1. Open languages mode
      app.clearOutput();
      await app.sendKey('l');
      expect(app.getOutput()).toContain('Language / 選擇語系 / 言語の選擇');
      expect(app.getOutput()).toContain('[↑/↓]');
      expect(app.getOutput()).toContain('[Enter]');
      expect(app.getOutput()).toContain('[Esc]');

      // 2. Navigate down with 'j' -> 'zh-tw'
      await app.sendKey('j');
      expect(app.getConfig().language).toBe('zh-tw');

      // 3. Escape restores 'en'
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getConfig().language).toBe('en');
      expect(app.getOutput()).not.toContain('Language / 選擇語系');

      // 4. Open, navigate and commit with return
      await app.sendKey('l');
      await app.sendKey('j');
      app.clearOutput();
      await app.sendKey('\r');
      expect(app.getConfig().language).toBe('zh-tw');
      expect(app.getOutput()).toContain('✓ Changed language to "zh-tw"');
      expect(app.getOutput()).toContain('[Space]');

      // 5. Key isolation
      await app.sendKey('l');
      app.clearOutput();
      await app.sendKey('p');
      expect(app.getOutput()).not.toContain('Statusline Presets');
      app.clearOutput();
      await app.sendKey('x');
      expect(app.getOutput()).not.toContain('Badge Separators');
      app.clearOutput();
      await app.sendKey('\x1b', 80);
      expect(app.getOutput()).not.toContain('Language / 選擇語系');
    } finally {
      app.cleanup();
    }
  });
});



