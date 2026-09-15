import { describe, it, expect } from 'vitest';
import { formatMeter } from '../src/formatters/meters.js';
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
    it('renders 100% bar with 10 filled blocks', () => {
      const result = formatMeter(100, { style: 'bar', width: 10 });
      expect(result).toBe('██████████');
      expect(result.length).toBe(10);
    });

    it('renders 50% bar with 5 filled blocks and 5 empty characters', () => {
      const defaultEmpty = formatMeter(50, { style: 'bar', width: 10 });
      // Accepts '░' or '·' for empty blocks
      expect(defaultEmpty).toMatch(/^█{5}[░·]{5}$/);
      expect(defaultEmpty).toBe('█████░░░░░');

      const dotEmpty = formatMeter(50, { style: 'bar', width: 10, emptyChar: '·' });
      expect(dotEmpty).toBe('█████·····');
    });

    it('renders 80% dots with 8 filled and 2 empty dots', () => {
      const result = formatMeter(80, { style: 'dots', width: 10 });
      expect(result).toBe('●●●●●●●●○○');
      expect(result.length).toBe(10);
    });

    it('renders text style with percentage string', () => {
      expect(formatMeter(75, { style: 'text' })).toBe('75%');
      expect(formatMeter(0, { style: 'text' })).toBe('0%');
      expect(formatMeter(100, { style: 'text' })).toBe('100%');
    });

    it('handles boundary conditions: 0%, 100%, and clamped bounds (<0, >100)', () => {
      // 0%
      expect(formatMeter(0, { style: 'bar', width: 10 })).toMatch(/^[░·]{10}$/);
      expect(formatMeter(0, { style: 'dots', width: 10 })).toBe('○○○○○○○○○○');
      expect(formatMeter(0, { style: 'text' })).toBe('0%');

      // 100%
      expect(formatMeter(100, { style: 'bar', width: 10 })).toBe('██████████');
      expect(formatMeter(100, { style: 'dots', width: 10 })).toBe('●●●●●●●●●●');
      expect(formatMeter(100, { style: 'text' })).toBe('100%');

      // Clamped < 0
      expect(formatMeter(-25, { style: 'bar', width: 10 })).toMatch(/^[░·]{10}$/);
      expect(formatMeter(-10, { style: 'dots', width: 10 })).toBe('○○○○○○○○○○');
      expect(formatMeter(-50, { style: 'text' })).toBe('0%');

      // Clamped > 100
      expect(formatMeter(150, { style: 'bar', width: 10 })).toBe('██████████');
      expect(formatMeter(200, { style: 'dots', width: 10 })).toBe('●●●●●●●●●●');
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

    it('context-used: in compact mode renders with "ctx" and meter', () => {
      // Text meter
      const compactTextCtx = createTestContext({
        style: { labels: 'compact', meter: 'text' }
      });
      const textRes = contextUsedWidget.render(compactTextCtx);
      expect(textRes.rawText).toContain('ctx');
      expect(textRes.label).toBe('ctx');
      expect(textRes.value).toBe('50.0%');

      // Bar meter
      const compactBarCtx = createTestContext({
        style: { labels: 'compact', meter: 'bar', meterWidth: 10 }
      });
      const barRes = contextUsedWidget.render(compactBarCtx);
      expect(barRes.rawText).toContain('ctx');
      expect(barRes.rawText).toMatch(/█{5}[░·]{5}/);
      expect(barRes.value).toMatch(/█{5}[░·]{5}/);

      // Dots meter
      const compactDotsCtx = createTestContext({
        style: { labels: 'compact', meter: 'dots', meterWidth: 10 }
      });
      const dotsRes = contextUsedWidget.render(compactDotsCtx);
      expect(dotsRes.rawText).toContain('ctx');
      expect(dotsRes.value).toBe('●●●●●○○○○○');

      // Verbose mode
      const verboseCtx = createTestContext({ style: { labels: 'verbose' } });
      const verboseRes = contextUsedWidget.render(verboseCtx);
      expect(verboseRes.rawText).toContain('Context Used:');
      expect(verboseRes.label).toBe('Context Used:');
    });

    it('quota & quota-weekly: in compact mode renders with "hourly" / "weekly" and meter', () => {
      // Hourly Quota in compact mode
      const compactQuotaCtx = createTestContext({
        style: { labels: 'compact', meter: 'bar', meterWidth: 10 }
      });
      const hourlyRes = quotaWidget.render(compactQuotaCtx);
      expect(hourlyRes.rawText).toContain('hourly');
      expect(hourlyRes.label).toBe('hourly');
      expect(hourlyRes.value).toMatch(/█{8}[░·]{2}/);

      // Hourly Quota in verbose mode
      const verboseQuotaCtx = createTestContext({ style: { labels: 'verbose' } });
      const verboseHourlyRes = quotaWidget.render(verboseQuotaCtx);
      expect(verboseHourlyRes.rawText).toContain('Hourly Available:');
      expect(verboseHourlyRes.label).toBe('Hourly Available:');

      // Weekly Quota in compact mode
      const compactWeeklyCtx = createTestContext({
        style: { labels: 'compact', meter: 'dots', meterWidth: 10 }
      });
      const weeklyRes = quotaWeeklyWidget.render(compactWeeklyCtx);
      expect(weeklyRes.rawText).toContain('weekly');
      expect(weeklyRes.label).toBe('weekly');
      expect(weeklyRes.value).toBe('●●●●●●○○○○');

      // Weekly Quota in verbose mode
      const verboseWeeklyCtx = createTestContext({ style: { labels: 'verbose' } });
      const verboseWeeklyRes = quotaWeeklyWidget.render(verboseWeeklyCtx);
      expect(verboseWeeklyRes.rawText).toContain('Weekly Available:');
      expect(verboseWeeklyRes.label).toBe('Weekly Available:');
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

    it('resolves widget-level style override over context-level style', () => {
      const ctx = createTestContext({
        style: { labels: 'verbose', meter: 'text' },
        widgetConfig: {
          id: 'model-name',
          enabled: true,
          style: { labels: 'compact' }
        }
      });
      const res = modelNameWidget.render(ctx);
      expect(res.rawText).toBe('Claude 3.7 Sonnet');
      expect(res.label).toBe('');
    });
  });
});
