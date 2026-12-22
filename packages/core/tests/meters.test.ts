import { describe, it, expect } from 'vitest';
import { formatMeter, resolveWidgetStyle } from '../src/formatters/meters.js';
import { stripAnsi } from '../src/formatters/cjk-width.js';
import { hexToAnsiFg } from '../src/formatters/ansi.js';
import { ANSI_BOLD } from '../src/themes/grading.js';
import { modelNameWidget } from '../src/widgets/standard/model.js';
import { quotaWidget, quotaWeeklyWidget } from '../src/widgets/standard/quota.js';
import { contextUsedWidget } from '../src/widgets/standard/context.js';
import { agentStateWidget, artifactsWidget, subagentsWidget } from '../src/widgets/standard/agent.js';
import { gitBranchWidget } from '../src/widgets/standard/vcs.js';
import { backgroundTasksWidget } from '../src/widgets/standard/system.js';
import { THEME_ANTIGRAVITY_NEON } from '../src/themes/index.js';
import { t } from '../src/i18n/index.js';
import type { WidgetContext } from '../src/types/widget.js';

describe('Meter Formatters & Style Subsystem', () => {
  const createTestContext = (overrides: Partial<WidgetContext> = {}): WidgetContext => ({
    theme: THEME_ANTIGRAVITY_NEON,
    language: 'en',
    t: (key: string, fallback?: string, params?: Record<string, string | number>) =>
      t(key, fallback, params, 'en'),
    meta: {
      model: { display_name: 'Claude 3.7 Sonnet' },
      agent_state: 'working',
      artifacts_count: 5,
      subagents: [{ status: 'running' }, { status: 'thinking' }],
      vcs: {
        branch: 'feat/meters-style',
        dirty: false,
        type: 'git'
      },
      context_window: {
        total_input_tokens: 50000,
        context_window_size: 100000,
        used_percentage: 50.0
      }
    },
    quotaCache: {
      models: {
        claude37sonnet: {
          remaining_percentage: 80.0,
          refreshes_in: '2h 15m'
        }
      },
      weekly: {
        '3p': {
          remaining_percentage: 60.0,
          refreshes_in: '4d 10h'
        }
      }
    },
    ...overrides
  });

  describe('formatMeter', () => {
    it('renders 100% bar with 10 filled blocks and visible percentage by default', () => {
      const result = formatMeter(100, { style: 'bar', width: 10 });
      expect(result).toBe('██████████ 100%');
      expect(stripAnsi(result)).toBe(result);
    });

    it('renders 50% bar with 5 filled blocks, 5 empty characters, and percentage by default', () => {
      const defaultEmpty = formatMeter(50, { style: 'bar', width: 10 });
      expect(defaultEmpty).toBe('█████░░░░░ 50%');

      const dotEmpty = formatMeter(50, { style: 'bar', width: 10, emptyChar: '·' });
      expect(dotEmpty).toBe('█████····· 50%');
    });

    it('renders 80% dots with 8 filled, 2 empty dots, and percentage by default', () => {
      const result = formatMeter(80, { style: 'dots', width: 10 });
      expect(result).toBe('●●●●●●●●○○ 80%');
    });

    it('formats decimal precision on bar, dots, and text styles', () => {
      expect(formatMeter(4.8, { style: 'bar', width: 10, precision: 1 })).toBe('░░░░░░░░░░ 4.8%');
      expect(formatMeter(50, { style: 'bar', width: 10, precision: 1 })).toBe('█████░░░░░ 50.0%');
      expect(formatMeter(0, { style: 'dots', width: 10, precision: 1 })).toBe('○○○○○○○○○○ 0.0%');
      expect(formatMeter(50, { style: 'text', precision: 1 })).toBe('50.0%');
      expect(formatMeter(4.8, { style: 'text', precision: -3 })).toBe('5%');
      expect(formatMeter(4.8, { style: 'bar', width: 10, precision: Number.NaN })).toBe('░░░░░░░░░░ 4%');
    });

    it('truncates percentage display without precision while preserving toFixed when precision is specified', () => {
      expect(formatMeter(31.86, { style: 'text' })).toBe('31%');
      expect(formatMeter(62.49, { style: 'text' })).toBe('62%');
      expect(formatMeter(99.99, { style: 'text' })).toBe('99%');
      expect(formatMeter(0.29 * 100, { style: 'text' })).toBe('29%');
      expect(formatMeter(0, { style: 'text' })).toBe('0%');
      expect(formatMeter(100, { style: 'text' })).toBe('100%');
      expect(formatMeter(31.86, { style: 'text', precision: 1 })).toBe('31.9%');
      expect(formatMeter(62.49, { style: 'bar', width: 10, precision: 1 })).toBe('██████░░░░ 62.5%');
    });

    it('supports showPercentage: false opt-out for bar and dots', () => {
      expect(formatMeter(100, { style: 'bar', width: 10, showPercentage: false })).toBe('██████████');
      expect(formatMeter(50, { style: 'bar', width: 10, showPercentage: false })).toBe('█████░░░░░');
      expect(formatMeter(80, { style: 'dots', width: 10, showPercentage: false })).toBe('●●●●●●●●○○');
      expect(formatMeter(0, { style: 'dots', width: 10, showPercentage: false })).toBe('○○○○○○○○○○');
      // Text style always outputs percentage
      expect(formatMeter(80, { style: 'text', showPercentage: false })).toBe('80%');
    });

    it('renders text style with percentage string', () => {
      expect(formatMeter(75, { style: 'text' })).toBe('75%');
      expect(formatMeter(0, { style: 'text' })).toBe('0%');
      expect(formatMeter(100, { style: 'text' })).toBe('100%');
    });

    it('handles boundary conditions: 0%, 100%, and clamped bounds (<0, >100)', () => {
      // 0%
      expect(formatMeter(0, { style: 'bar', width: 10 })).toBe('░░░░░░░░░░ 0%');
      expect(formatMeter(0, { style: 'dots', width: 10 })).toBe('○○○○○○○○○○ 0%');
      expect(formatMeter(0, { style: 'text' })).toBe('0%');

      // 100%
      expect(formatMeter(100, { style: 'bar', width: 10 })).toBe('██████████ 100%');
      expect(formatMeter(100, { style: 'dots', width: 10 })).toBe('●●●●●●●●●● 100%');
      expect(formatMeter(100, { style: 'text' })).toBe('100%');

      // Clamped < 0
      expect(formatMeter(-25, { style: 'bar', width: 10 })).toBe('░░░░░░░░░░ 0%');
      expect(formatMeter(-10, { style: 'dots', width: 10 })).toBe('○○○○○○○○○○ 0%');
      expect(formatMeter(-50, { style: 'text' })).toBe('0%');

      // Clamped > 100
      expect(formatMeter(150, { style: 'bar', width: 10 })).toBe('██████████ 100%');
      expect(formatMeter(200, { style: 'dots', width: 10 })).toBe('●●●●●●●●●● 100%');
      expect(formatMeter(125, { style: 'text' })).toBe('100%');
    });
  });

  describe('Widget compact vs verbose rendering', () => {
    it('model-name: in compact mode renders value without "Model:" label, and includes it in verbose mode', () => {
      const compactCtx = createTestContext({ style: { labels: 'compact' } });
      const compactRes = modelNameWidget.render(compactCtx);
      expect(compactRes.rawText).toBe('Claude 3.7 Sonnet');
      expect(compactRes.rawText).not.toContain('Model:');
      expect(compactRes.label).toBe('');
      expect(compactRes.value).toBe('Claude 3.7 Sonnet');

      const verboseCtx = createTestContext({ style: { labels: 'verbose' } });
      const verboseRes = modelNameWidget.render(verboseCtx);
      expect(verboseRes.rawText).toContain('Model: Claude 3.7 Sonnet');
      expect(verboseRes.label).toBe('Model:');
      expect(verboseRes.value).toBe('Claude 3.7 Sonnet');
    });

    it('context-used: in compact mode renders with "ctx" and meter with percentage', () => {
      // Text meter
      const compactTextCtx = createTestContext({
        style: { labels: 'compact', meter: 'text' }
      });
      const textRes = contextUsedWidget.render(compactTextCtx);
      expect(textRes.rawText).toBe('ctx 50.0%');
      expect(textRes.label).toBe('ctx');
      expect(textRes.value).toBe('50.0%');
      expect(stripAnsi(textRes.formattedText)).toBe(textRes.rawText);

      // Bar meter
      const compactBarCtx = createTestContext({
        style: { labels: 'compact', meter: 'bar', meterWidth: 10 }
      });
      const barRes = contextUsedWidget.render(compactBarCtx);
      expect(barRes.rawText).toBe('ctx █████░░░░░ 50.0%');
      expect(barRes.value).toBe('█████░░░░░ 50.0%');
      expect(stripAnsi(barRes.formattedText)).toBe(barRes.rawText);

      // Dots meter
      const compactDotsCtx = createTestContext({
        style: { labels: 'compact', meter: 'dots', meterWidth: 10 }
      });
      const dotsRes = contextUsedWidget.render(compactDotsCtx);
      expect(dotsRes.rawText).toBe('ctx ●●●●●○○○○○ 50.0%');
      expect(dotsRes.value).toBe('●●●●●○○○○○ 50.0%');
      expect(stripAnsi(dotsRes.formattedText)).toBe(dotsRes.rawText);

      // Verbose mode
      const verboseCtx = createTestContext({ style: { labels: 'verbose' } });
      const verboseRes = contextUsedWidget.render(verboseCtx);
      expect(verboseRes.rawText).toContain('Context Used:');
      expect(verboseRes.label).toBe('Context Used:');
      expect(stripAnsi(verboseRes.formattedText)).toBe(verboseRes.rawText);
    });

    it('quota & quota-weekly: in compact mode renders with "hourly" / "weekly" and meter with percentage', () => {
      // Hourly Quota in compact mode
      const compactQuotaCtx = createTestContext({
        style: { labels: 'compact', meter: 'bar', meterWidth: 10 }
      });
      const hourlyRes = quotaWidget.render(compactQuotaCtx);
      expect(hourlyRes.rawText).toBe('hourly ████████░░ 80%');
      expect(hourlyRes.label).toBe('hourly');
      expect(hourlyRes.value).toBe('████████░░ 80%');
      expect(stripAnsi(hourlyRes.formattedText)).toBe(hourlyRes.rawText);

      // Hourly Quota in verbose mode
      const verboseQuotaCtx = createTestContext({ style: { labels: 'verbose' } });
      const verboseHourlyRes = quotaWidget.render(verboseQuotaCtx);
      expect(verboseHourlyRes.rawText).toContain('Hourly Available:');
      expect(verboseHourlyRes.label).toBe('Hourly Available:');
      expect(stripAnsi(verboseHourlyRes.formattedText)).toBe(verboseHourlyRes.rawText);

      // Weekly Quota in compact mode
      const compactWeeklyCtx = createTestContext({
        style: { labels: 'compact', meter: 'dots', meterWidth: 10 }
      });
      const weeklyRes = quotaWeeklyWidget.render(compactWeeklyCtx);
      expect(weeklyRes.rawText).toBe('weekly ●●●●●●○○○○ 60%');
      expect(weeklyRes.label).toBe('weekly');
      expect(weeklyRes.value).toBe('●●●●●●○○○○ 60%');
      expect(stripAnsi(weeklyRes.formattedText)).toBe(weeklyRes.rawText);

      // Weekly Quota in verbose mode
      const verboseWeeklyCtx = createTestContext({ style: { labels: 'verbose' } });
      const verboseWeeklyRes = quotaWeeklyWidget.render(verboseWeeklyCtx);
      expect(verboseWeeklyRes.rawText).toContain('Weekly Available:');
      expect(verboseWeeklyRes.label).toBe('Weekly Available:');
      expect(stripAnsi(verboseWeeklyRes.formattedText)).toBe(verboseWeeklyRes.rawText);
    });

    it('preserves stripAnsi(formattedText) === rawText and ANSI contrast across all meter styles, label modes, and showPercentage flags', () => {
      const labelColor = hexToAnsiFg(THEME_ANTIGRAVITY_NEON.palette.label);
      const meters: Array<'bar' | 'dots' | 'text'> = ['bar', 'dots', 'text'];
      const labels: Array<'compact' | 'verbose' | 'none'> = ['compact', 'verbose', 'none'];
      const showPercentages = [true, false];
      const percentages = [0, 4.8, 50, 80, 100];

      for (const meter of meters) {
        for (const labelMode of labels) {
          for (const showPercentage of showPercentages) {
            for (const pct of percentages) {
              const ctx = createTestContext({
                style: { labels: labelMode, meter, meterWidth: 10, showPercentage },
                meta: {
                  model: { display_name: 'Claude 3.7 Sonnet' },
                  context_window: {
                    total_input_tokens: pct * 1000,
                    context_window_size: 100000,
                    used_percentage: pct
                  }
                },
                quota: {
                  availablePercentage: pct,
                  weeklyPercentageGemini: pct
                }
              });

              for (const widget of [quotaWidget, quotaWeeklyWidget, contextUsedWidget]) {
                const res = widget.render(ctx);
                expect(stripAnsi(res.formattedText)).toBe(res.rawText);

                if (meter !== 'text' && pct > 0 && pct < 100) {
                  // Empty track rendered in muted labelColor; filled track & percentage in bold tier color
                  const emptyGlyph = meter === 'dots' ? '○' : '░';
                  const filledGlyph = meter === 'dots' ? '●' : '█';
                  if (res.value.includes(emptyGlyph)) {
                    expect(res.formattedText).toContain(`${labelColor}${emptyGlyph}`);
                  }
                  if (res.value.includes(filledGlyph)) {
                    expect(res.formattedText).toContain(`${ANSI_BOLD}${filledGlyph}`);
                  }
                }
                if (showPercentage && meter !== 'text') {
                  expect(res.value).toContain('%');
                }
                if (!showPercentage && meter !== 'text') {
                  expect(res.value).not.toContain('%');
                }
              }
            }
          }
        }
      }
    });

    it('agent-state & git-branch: in compact mode omit redundant labels', () => {
      // Agent state compact vs verbose
      const compactStateCtx = createTestContext({ style: { labels: 'compact' } });
      const stateCompactRes = agentStateWidget.render(compactStateCtx);
      expect(stateCompactRes.rawText).toBe('working');
      expect(stateCompactRes.label).toBe('');

      const verboseStateCtx = createTestContext({ style: { labels: 'verbose' } });
      const stateVerboseRes = agentStateWidget.render(verboseStateCtx);
      expect(stateVerboseRes.rawText).toContain('Agent: working');
      expect(stateVerboseRes.label).toBe('Agent:');

      // Git branch compact vs verbose
      const compactGitCtx = createTestContext({ style: { labels: 'compact' } });
      const gitCompactRes = gitBranchWidget.render(compactGitCtx);
      expect(gitCompactRes.rawText).toBe('feat/meters-style');
      expect(gitCompactRes.label).toBe('');

      const verboseGitCtx = createTestContext({ style: { labels: 'verbose' } });
      const gitVerboseRes = gitBranchWidget.render(verboseGitCtx);
      expect(gitVerboseRes.rawText).toContain('Git: feat/meters-style');
      expect(gitVerboseRes.label).toBe('Git:');
    });

    it('artifacts & subagents widgets: keep compact label in compact mode (ambiguous counter protection)', () => {
      // Artifacts in compact mode
      const compactArtCtx = createTestContext({ style: { labels: 'compact' } });
      const artCompactRes = artifactsWidget.render(compactArtCtx);
      expect(artCompactRes.label).toBe('artifacts');
      expect(artCompactRes.rawText).toBe('artifacts 5');
      expect(artCompactRes.value).toBe('5');

      // Artifacts in verbose mode
      const verboseArtCtx = createTestContext({ style: { labels: 'verbose' } });
      const artVerboseRes = artifactsWidget.render(verboseArtCtx);
      expect(artVerboseRes.label).toBe('Cumulative Outputs:');
      expect(artVerboseRes.rawText).toBe('Cumulative Outputs: 5');

      // Subagents in compact mode
      const compactSubCtx = createTestContext({ style: { labels: 'compact' } });
      const subCompactRes = subagentsWidget.render(compactSubCtx);
      expect(subCompactRes.label).toBe('subagents');
      expect(subCompactRes.rawText).toBe('subagents 2');
      expect(subCompactRes.value).toBe('2');

      // Subagents in verbose mode
      const verboseSubCtx = createTestContext({ style: { labels: 'verbose' } });
      const subVerboseRes = subagentsWidget.render(verboseSubCtx);
      expect(subVerboseRes.label).toBe('Subagents:');
      expect(subVerboseRes.rawText).toBe('Subagents: 2');

      // Background tasks in compact mode
      const compactTasksCtx = createTestContext({
        style: { labels: 'compact' },
        meta: { background_tasks_count: 3 }
      });
      const tasksCompactRes = backgroundTasksWidget.render(compactTasksCtx);
      expect(tasksCompactRes.label).toBe('tasks');
      expect(tasksCompactRes.rawText).toBe('tasks 3');
      expect(tasksCompactRes.value).toBe('3');

      // Background tasks in verbose mode
      const verboseTasksCtx = createTestContext({
        style: { labels: 'verbose' },
        meta: { background_tasks_count: 3 }
      });
      const tasksVerboseRes = backgroundTasksWidget.render(verboseTasksCtx);
      expect(tasksVerboseRes.label).toBe('BG:');
      expect(tasksVerboseRes.rawText).toBe('BG: 3');
    });

    it('resolves widget-level style override over context-level style including showPercentage', () => {
      const ctx = createTestContext({
        style: { labels: 'verbose', meter: 'text', showPercentage: true },
        widgetConfig: {
          id: 'model-name',
          enabled: true,
          style: { labels: 'compact' }
        }
      });
      const res = modelNameWidget.render(ctx);
      expect(res.rawText).toBe('Claude 3.7 Sonnet');
      expect(res.label).toBe('');

      // Widget-level showPercentage: false overrides context-level showPercentage: true
      const hidePctCtx = createTestContext({
        style: { labels: 'compact', meter: 'bar', meterWidth: 10, showPercentage: true },
        widgetConfig: {
          id: 'quota',
          enabled: true,
          style: { showPercentage: false }
        }
      });
      expect(resolveWidgetStyle(hidePctCtx).showPercentage).toBe(false);
      const hiddenRes = quotaWidget.render(hidePctCtx);
      expect(hiddenRes.value).toBe('████████░░');
      expect(hiddenRes.rawText).toBe('hourly ████████░░');
      expect(stripAnsi(hiddenRes.formattedText)).toBe(hiddenRes.rawText);

      // Widget-level showPercentage: true overrides context-level showPercentage: false
      const showPctCtx = createTestContext({
        style: { labels: 'compact', meter: 'dots', meterWidth: 10, showPercentage: false },
        widgetConfig: {
          id: 'quota-weekly',
          enabled: true,
          style: { showPercentage: true }
        }
      });
      expect(resolveWidgetStyle(showPctCtx).showPercentage).toBe(true);
      const shownRes = quotaWeeklyWidget.render(showPctCtx);
      expect(shownRes.value).toBe('●●●●●●○○○○ 60%');
      expect(stripAnsi(shownRes.formattedText)).toBe(shownRes.rawText);

      // Default when unspecified is true
      expect(resolveWidgetStyle(createTestContext()).showPercentage).toBe(true);
    });
  });
});
