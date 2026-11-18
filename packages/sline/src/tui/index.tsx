import { render } from 'ink';
import { loadConfig, type SlineConfig, type WidgetConfig } from '@sline/core';
import { App } from './App.js';
import { OnboardingWizard } from './components/OnboardingWizard.js';

export * from './App.js';
export type { TuiViewMode } from './App.js';
export * from './components/Header.js';
export * from './components/LivePreview.js';
export * from './components/WidgetList.js';
export * from './components/Inspector.js';
export * from './components/Footer.js';
export * from './components/ThemeModal.js';
export * from './components/PresetModal.js';
export * from './components/SeparatorModal.js';
export * from './components/LanguageModal.js';
export * from './components/SelectionList.js';
export * from './components/OnboardingWizard.js';
export * from './components/PresetWizard.js';

/**
 * Computes single-column layout dimensions for dashboard layout based on terminal size.
 */
export function computeDashboardLayout(termWidth: number = 120, termHeight: number = 32): {
  leftWidth: number;
  rightWidth: number;
  contentWidth: number;
  width: number;
  height: number;
  isCompact: boolean;
} {
  const leftWidth = Math.floor(termWidth * 0.5);
  const rightWidth = termWidth - leftWidth - 2;
  const contentWidth = termWidth;
  return {
    leftWidth,
    rightWidth,
    contentWidth,
    width: contentWidth,
    height: Math.max(10, termHeight - 6),
    isCompact: termWidth < 80
  };
}

/**
 * Helper to join badges with separator for preview box.
 */
export function renderPreviewBox(badges: string[], separator: string = ''): string {
  return badges.join(` ${separator} `);
}

/**
 * Helper to toggle a widget's enabled status in a list.
 */
export function toggleWidget(list: WidgetConfig[], id: string): WidgetConfig[] {
  return list.map(w => (w.id === id ? { ...w, enabled: !w.enabled } : w));
}

/**
 * Helper to inspect widget metadata.
 */
export function inspectWidget(widgetId: string): { id: string; name: string; color: string; icon: string } {
  return { id: widgetId, name: 'Model Badge', color: 'Auto', icon: '🤖' };
}

/**
 * Handles in-session prompt input and detects !sline escape command.
 */
export function handlePromptInput(input: string): { isEscape: boolean; action: string; tokensCost: number } {
  if (input.trim() === '!sline') {
    return { isEscape: true, action: 'open_tui', tokensCost: 0 };
  }
  return { isEscape: false, action: 'send_to_llm', tokensCost: 1000 };
}

/**
 * Keybinding state dispatcher helper for single-column navigation.
 */
export function dispatchKey(key: string, state: any): any {
  if (key === 'up' || key === 'k') return { ...state, cursor: Math.max(0, (state.cursor || 0) - 1) };
  if (key === 'down' || key === 'j') return { ...state, cursor: (state.cursor || 0) + 1 };
  if (key === 'K' || key === 'shift+up') return { ...state, reordered: 'up' };
  if (key === 'J' || key === 'shift+down') return { ...state, reordered: 'down' };
  if (key === 'tab') return { ...state, activePane: state.activePane === 'left' ? 'right' : 'left' };
  if (key === 'space') return { ...state, toggled: !state.toggled };
  if (key === 'ctrl+l') return { ...state, redrawn: true };
  if (key === 'q') return { ...state, shouldQuit: true };
  return state;
}

/**
 * Creates mock dev runner for pnpm dev:tui.
 */
export function createMockRunner(): {
  mode: string;
  terminalWidth: number;
  terminalHeight: number;
  isHotReloadEnabled: boolean;
  exitCleanly: boolean;
} {
  return {
    mode: 'mock',
    terminalWidth: 120,
    terminalHeight: 32,
    isHotReloadEnabled: true,
    exitCleanly: true
  };
}

/**
 * Launches the interactive Ink TUI dashboard in full screen.
 */
export async function launchDashboard(config?: SlineConfig): Promise<void> {
  const activeConfig = config || loadConfig();
  if (process.stdout.isTTY && typeof process.stdout.write === 'function') {
    process.stdout.write('\x1b[2J\x1b[3J\x1b[H');
  }
  const { waitUntilExit } = render(<App initialConfig={activeConfig} />, {
    alternateScreen: true
  });
  await waitUntilExit();
}

/**
 * Launches the first-time guided onboarding wizard.
 */
export async function launchOnboardingWizard(): Promise<void> {
  if (process.stdout.isTTY && typeof process.stdout.write === 'function') {
    process.stdout.write('\x1b[2J\x1b[3J\x1b[H');
  }
  const { waitUntilExit } = render(<OnboardingWizard />, {
    alternateScreen: true
  });
  await waitUntilExit();
}
