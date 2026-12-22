import { describe, it, expect } from 'vitest';
import {
  WidgetRegistry,
  defaultWidgetRegistry,
  STANDARD_WIDGETS,
  runCustomCommand,
  renderCommandWidget,
  resolveModelQuota,
  resolveWeeklyQuota,
  parseMetaQuota,
  formatOrchestratorLabel,
  formatTokens,
  safeGetCount,
  stripAnsi
} from '../src/widgets/index.js';
import { THEME_ANTIGRAVITY_NEON } from '../src/themes/index.js';
import { t } from '../src/i18n/index.js';
import type { WidgetContext, CommandWidgetConfig } from '../src/types/widget.js';

describe('widgets engine and registry', () => {
  const createMockContext = (overrides: Partial<WidgetContext> = {}): WidgetContext => ({
    theme: THEME_ANTIGRAVITY_NEON,
    language: 'en',
    style: { labels: 'verbose' },
    t: (key: string, fallback?: string, params?: Record<string, string | number>) =>
      t(key, fallback, params, 'en'),
    meta: {
      model: { display_name: 'Claude 3.7 Sonnet' },
      agent_state: 'working',
      cycle_mode: 'plan',
      tool_confirmation_pending: true,
      pending_input_count: 2,
      background_tasks_count: 3,
      subagents: [
        { status: 'running' },
        { status: 'completed' }, // filtered out
        { status: 'thinking' }
      ],
      artifacts_count: 5,
      conversation_id: '12345678-abcd-ef01-2345-6789abcdef01',
      version: '1.2.0',
      account: {
        email: 'user@example.com',
        plan_tier: 'Pro'
      },
      project: {
        path: '/workspace/projects/sline',
        name: 'sline'
      },
      vcs: {
        branch: 'feat/statusline-core',
        dirty: true,
        type: 'git'
      },
      sandbox: {
        enabled: true,
        allow_network: false
      },
      context_window: {
        total_input_tokens: 15400,
        total_output_tokens: 2100,
        used_percentage: 15.4,
        context_window_size: 100000
      }
    },
    quotaCache: {
      email: 'user@example.com',
      planTier: 'Pro',
      models: {
        claude37sonnet: {
          remaining_percentage: 82.5,
          refreshes_in: '2h 15m'
        },
        gemini25pro: {
          remaining_percentage: 45.0,
          refreshes_in: '4h 00m'
        }
      },
      weekly: {
        '3p': {
          remaining_percentage: 70.0,
          refreshes_in: '5d 12h'
        },
        gemini: {
          remaining_percentage: 95.0,
          refreshes_in: '6d 20h'
        }
      }
    },
    ...overrides
  });

  it('contains all 26 standard widgets plus newline aliases in STANDARD_WIDGETS', () => {
    expect(STANDARD_WIDGETS.length).toBeGreaterThanOrEqual(28);
    const ids = STANDARD_WIDGETS.map(w => w.id);

    const requiredIds = [
      'model-name',
      'quota',
      'quota-reset-countdown',
      'quota-weekly',
      'quota-weekly-countdown',
      'context-used',
      'token-count',
      'git-branch',
      'vcs-dirty',
      'vcs-type',
      'memory-usage',
      'agent-state',
      'agent-profile',
      'sandbox-status',
      'tool-confirmation',
      'pending-input',
      'background-tasks',
      'subagents',
      'artifacts',
      'account-email',
      'plan-tier',
      'project-path',
      'project-full-path',
      'cli-version',
      'conversation-id',
      'mode',
      'n',
      'newline'
    ];

    for (const reqId of requiredIds) {
      expect(ids).toContain(reqId);
    }
  });

  it('renders model-name widget with branding and correct value', () => {
    const ctx = createMockContext();
    const res = defaultWidgetRegistry.renderWidget('model-name', ctx);
    expect(res).not.toBeNull();
    const r = res as any;
    expect(r.value).toBe('Claude 3.7 Sonnet');
    expect(r.rawText).toContain('Model: Claude 3.7 Sonnet');
    expect(r.formattedText).toContain('\x1b[');
  });

  it('resolves quota and countdown with multi-tier matching', () => {
    const ctx = createMockContext();
    const quotaRes = defaultWidgetRegistry.renderWidget('quota', ctx) as any;
    expect(quotaRes.value).toBe('82%'); // 82.5 truncated

    const countdownRes = defaultWidgetRegistry.renderWidget('quota-reset-countdown', ctx) as any;
    expect(countdownRes.value).toBe('2h 15m');

    const weeklyRes = defaultWidgetRegistry.renderWidget('quota-weekly', ctx) as any;
    expect(weeklyRes.value).toBe('70%');

    const weeklyCountdownRes = defaultWidgetRegistry.renderWidget('quota-weekly-countdown', ctx) as any;
    expect(weeklyCountdownRes.value).toBe('5d 12h');
  });

  it('computes dynamic reset countdown when reset_time ISO timestamp is provided', () => {
    const futureReset = new Date(Date.now() + 45 * 60 * 1000).toISOString();
    const ctx = createMockContext({
      quota: undefined,
      quotaCache: {
        models: {
          claude37sonnet: {
            remaining_percentage: 95,
            reset_time: futureReset,
            refreshes_in: 'old_static_value'
          }
        },
        weekly: {
          '3p': {
            remaining_percentage: 90,
            reset_time: futureReset,
            refreshes_in: 'old_weekly_value'
          }
        }
      }
    });

    const countdownRes = defaultWidgetRegistry.renderWidget('quota-reset-countdown', ctx) as any;
    expect(countdownRes.value).toMatch(/^4[45]m$/);

    const weeklyCountdownRes = defaultWidgetRegistry.renderWidget('quota-weekly-countdown', ctx) as any;
    expect(weeklyCountdownRes.value).toMatch(/^4[45]m$/);
  });

  it('renders context-used and token-count widgets accurately', () => {
    const ctx = createMockContext();
    const contextRes = defaultWidgetRegistry.renderWidget('context-used', ctx) as any;
    expect(contextRes.value).toBe('15.4%');

    const tokenRes = defaultWidgetRegistry.renderWidget('token-count', ctx) as any;
    expect(tokenRes.value).toBe('15.4k / 100.0k');

    expect(formatTokens(1500000)).toBe('1.5M');
    expect(formatTokens(450)).toBe('450');
  });

  it('renders VCS widgets (git-branch, vcs-dirty, vcs-type)', () => {
    const ctx = createMockContext();
    const branchRes = defaultWidgetRegistry.renderWidget('git-branch', ctx) as any;
    expect(branchRes.value).toBe('feat/statusline-core');

    const dirtyRes = defaultWidgetRegistry.renderWidget('vcs-dirty', ctx) as any;
    expect(dirtyRes.value).toBe('✗ dirty');

    const typeRes = defaultWidgetRegistry.renderWidget('vcs-type', ctx) as any;
    expect(typeRes.value).toBe('git');
  });

  it('renders system widgets (memory-usage, sandbox-status, background-tasks, cli-version)', () => {
    const ctx = createMockContext({
      systemMetrics: { rssMemoryMB: 128 }
    });
    const memRes = defaultWidgetRegistry.renderWidget('memory-usage', ctx) as any;
    expect(memRes.value).toBe('128MB');

    const sbRes = defaultWidgetRegistry.renderWidget('sandbox-status', ctx) as any;
    expect(sbRes.value).toBe('on (no-net)');

    const bgRes = defaultWidgetRegistry.renderWidget('background-tasks', ctx) as any;
    expect(bgRes.value).toBe('3');

    const cliRes = defaultWidgetRegistry.renderWidget('cli-version', ctx) as any;
    expect(cliRes.value).toBe('v1.2.0');
  });

  it('renders agent widgets (state, profile, confirmation, pending input, subagents, artifacts, conv ID, mode)', () => {
    const ctx = createMockContext();

    const stateRes = defaultWidgetRegistry.renderWidget('agent-state', ctx) as any;
    expect(stateRes.value).toBe('working');

    const profRes = defaultWidgetRegistry.renderWidget('agent-profile', ctx) as any;
    expect(profRes.value).toBe('Default');

    const confirmRes = defaultWidgetRegistry.renderWidget('tool-confirmation', ctx) as any;
    expect(confirmRes.value).toBe('waiting');

    const inputRes = defaultWidgetRegistry.renderWidget('pending-input', ctx) as any;
    expect(inputRes.value).toBe('2');

    const subRes = defaultWidgetRegistry.renderWidget('subagents', ctx) as any;
    expect(subRes.value).toBe('2'); // 3 total minus 1 completed

    const artRes = defaultWidgetRegistry.renderWidget('artifacts', ctx) as any;
    expect(artRes.value).toBe('5');

    const convRes = defaultWidgetRegistry.renderWidget('conversation-id', ctx) as any;
    expect(convRes.value).toBe('12345678');

    const modeRes = defaultWidgetRegistry.renderWidget('mode', ctx) as any;
    expect(modeRes.value).toBe('Plan');
  });

  it('renders account & project widgets', () => {
    const ctx = createMockContext();
    const emailRes = defaultWidgetRegistry.renderWidget('account-email', ctx) as any;
    expect(emailRes.value).toBe('user@example.com');

    const planRes = defaultWidgetRegistry.renderWidget('plan-tier', ctx) as any;
    expect(planRes.value).toBe('Pro');

    const projRes = defaultWidgetRegistry.renderWidget('project-path', ctx) as any;
    expect(projRes.value).toBe('sline');

    const fullPathRes = defaultWidgetRegistry.renderWidget('project-full-path', ctx) as any;
    expect(fullPathRes.value).toBe('/workspace/projects/sline');
  });

  it('renders newline segments (n, newline)', () => {
    const ctx = createMockContext();
    const nRes = defaultWidgetRegistry.renderWidget('n', ctx) as any;
    expect(nRes.rawText).toBe('\n');
    expect(nRes.isNewline).toBe(true);

    const nlRes = defaultWidgetRegistry.renderWidget('newline', ctx) as any;
    expect(nlRes.rawText).toBe('\n');
  });

  it('executes custom command widget and formats output', async () => {
    const ctx = createMockContext();
    const cmdConfig: CommandWidgetConfig = {
      id: 'node-version',
      type: 'command',
      enabled: true,
      command: 'node -e "console.log(\'v22.0.0\')"',
      label: 'Node',
      color: '#57caff'
    };

    const res = await renderCommandWidget(cmdConfig, ctx);
    expect(res.isEmpty).toBe(false);
    expect(res.value).toBe('v22.0.0');
    expect(res.rawText).toBe('Node: v22.0.0');
  });

  it('handles command widget errors and timeouts gracefully', async () => {
    const ctx = createMockContext();
    const cmdConfig: CommandWidgetConfig = {
      id: 'failing-cmd',
      type: 'command',
      enabled: true,
      command: 'non_existent_command_123456',
      timeoutMs: 500
    };

    const res = await renderCommandWidget(cmdConfig, ctx);
    expect(res.isEmpty).toBe(true);
  });

  it('correctly parses live meta.quota from Antigravity CLI stdin', () => {
    const parsed = parseMetaQuota({
      email: 'user@example.com',
      plan_tier: 'Google AI Pro',
      quota: {
        '3p-5h': {
          remaining_fraction: 1,
          reset_time: '2026-09-16T22:11:34Z',
          reset_in_seconds: 17952
        },
        '3p-weekly': {
          remaining_fraction: 0.96299493,
          reset_time: '2026-09-22T04:07:56Z',
          reset_in_seconds: 471334
        },
        'gemini-5h': {
          remaining_fraction: 0.3759493,
          reset_time: '2026-09-16T20:13:32Z',
          reset_in_seconds: 10870
        },
        'gemini-weekly': {
          remaining_fraction: 0.7482085,
          reset_time: '2026-09-23T04:43:43Z',
          reset_in_seconds: 559881
        }
      }
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.email).toBe('user@example.com');
    expect(parsed?.planTier).toBe('Google AI Pro');
    expect(parsed?.models?.['gemini5h']?.remaining_percentage).toBeCloseTo(37.59, 1);
    expect(parsed?.models?.['gemini']?.remaining_percentage).toBeCloseTo(37.59, 1);
    expect(parsed?.models?.['3p']?.remaining_percentage).toBe(100);
    expect(parsed?.weekly?.['gemini']?.remaining_percentage).toBeCloseTo(74.82, 1);
    expect(parsed?.weekly?.['3p']?.remaining_percentage).toBeCloseTo(96.3, 1);

    // Test resolveModelQuota and resolveWeeklyQuota against this live parsed cache
    const geminiQuota = resolveModelQuota('Gemini 3.7 Flash (High)', parsed);
    expect(geminiQuota.remaining_percentage).toBeCloseTo(37.59, 1);

    const claudeQuota = resolveModelQuota('Claude 3.7 Sonnet', parsed);
    expect(claudeQuota.remaining_percentage).toBe(100);

    const geminiWeekly = resolveWeeklyQuota('Gemini 3.7 Flash (High)', parsed);
    expect(geminiWeekly.remaining_percentage).toBeCloseTo(74.82, 1);

    const claudeWeekly = resolveWeeklyQuota('Claude 3.7 Sonnet', parsed);
    expect(claudeWeekly.remaining_percentage).toBeCloseTo(96.3, 1);
  });

  it('prioritizes live meta email and plan tier over stale cache in account widgets', () => {
    const ctx = createMockContext({
      meta: {
        email: 'real_user@gmail.com',
        plan_tier: 'Google AI Pro',
        model: { display_name: 'Gemini 3.7 Flash' }
      },
      quotaCache: {
        email: 'user_49@example.com',
        planTier: 'Free',
        models: {}
      }
    });

    const emailRes = defaultWidgetRegistry.renderWidget('account-email', ctx) as any;
    expect(emailRes.value).toBe('real_user@gmail.com');

    const planRes = defaultWidgetRegistry.renderWidget('plan-tier', ctx) as any;
    expect(planRes.value).toBe('Google AI Pro');
  });

  it('detects Gemini and 3P quota pools for Orchestrator and Gemini codenames without falling through to stale entries', () => {
    const cache = {
      models: {
        gemini: { remaining_percentage: 62.49, refreshes_in: '3h 10m' },
        gemini5h: { remaining_percentage: 62.49, refreshes_in: '3h 10m' },
        '3p': { remaining_percentage: 100, refreshes_in: '4h 59m' },
        '3p5h': { remaining_percentage: 100, refreshes_in: '4h 59m' },
        claudesonnet55medium: {
          remaining_percentage: 20.12,
          reset_time: new Date(Date.now() - 60_000).toISOString(),
          refreshes_in: 'reset now'
        }
      },
      weekly: {
        gemini: { remaining_percentage: 31.86, refreshes_in: '4d 12h' },
        '3p': { remaining_percentage: 50.0, refreshes_in: '2d 6h' }
      }
    };

    const geminiModels = [
      'Orchestrator (Neon)',
      'Orchestrator (Carbon)',
      'Orchestrator',
      'Gemini Neon',
      'Gemini Carbon',
      'Gemini Helium',
      'Gemini Hydrogen'
    ];
    for (const model of geminiModels) {
      expect(resolveModelQuota(model, cache).remaining_percentage).toBeCloseTo(62.49, 2);
      expect(resolveWeeklyQuota(model, cache).remaining_percentage).toBeCloseTo(31.86, 2);
    }

    const threePModels = [
      'Orchestrator (Opus 5.5)',
      'Orchestrator (Claude Sonnet 5.5)'
    ];
    for (const model of threePModels) {
      expect(resolveModelQuota(model, cache).remaining_percentage).toBe(100);
      expect(resolveWeeklyQuota(model, cache).remaining_percentage).toBe(50.0);
    }
  });

  it('formats intuitive Orchestrator planner/executor labels, vendor colors, and model.effort', () => {
    expect(
      formatOrchestratorLabel('Orchestrator (Neon)', {
        planner: 'Gemini Neon (Medium)',
        executor: 'Gemini Helium (XHigh)'
      })
    ).toBe('Orchestrator (Neon × Helium)');

    expect(
      formatOrchestratorLabel('Orchestrator (Neon)', {
        planner: 'Gemini Neon (Medium)',
        executor: 'Claude Sonnet 5.5 (High)'
      })
    ).toBe('Orchestrator (Neon × Sonnet 5.5)');

    expect(
      formatOrchestratorLabel('Orchestrator (Neon)', {
        planner: 'Claude Opus 5.5 (High)',
        executor: 'Claude Sonnet 5.5 (High)'
      })
    ).toBe('Orchestrator (Opus 5.5 × Sonnet 5.5)');

    expect(
      formatOrchestratorLabel('Orchestrator (Neon)', {
        planner: 'Gemini Neon (High)',
        executor: 'Gemini Neon (Low)'
      })
    ).toBe('Orchestrator (Neon (High) × Neon (Low))');

    // Non-orchestrator ignores stale orchestrator config and appends effort only when missing
    const nonOrchCtx = createMockContext({
      style: { labels: 'compact' },
      orchestrator: { planner: 'Claude Opus 5.5 (High)', executor: 'Claude Sonnet 5.5 (High)' },
      meta: { model: { display_name: 'Gemini Carbon', effort: 'high' } }
    });
    const nonOrchRes = defaultWidgetRegistry.renderWidget('model-name', nonOrchCtx) as any;
    expect(nonOrchRes.value).toBe('Gemini Carbon (High)');

    const effortAlreadyPresentCtx = createMockContext({
      style: { labels: 'compact' },
      meta: { model: { display_name: 'Gemini Carbon (Medium)', effort: 'medium' } }
    });
    const alreadyRes = defaultWidgetRegistry.renderWidget('model-name', effortAlreadyPresentCtx) as any;
    expect(alreadyRes.value).toBe('Gemini Carbon (Medium)');

    // Orchestrator vendor color comes from planner (Claude Opus -> Claude vendor color)
    const claudeOrchCtx = createMockContext({
      style: { labels: 'compact' },
      orchestrator: { planner: 'Claude Opus 5.5 (High)', executor: 'Claude Sonnet 5.5 (High)' },
      meta: { model: { display_name: 'Orchestrator (Neon)' } }
    });
    const claudeOrchRes = defaultWidgetRegistry.renderWidget('model-name', claudeOrchCtx) as any;
    expect(claudeOrchRes.value).toBe('Orchestrator (Opus 5.5 × Sonnet 5.5)');
    expect(claudeOrchRes.color).toBe(THEME_ANTIGRAVITY_NEON.vendorColors.claude);
  });

  it('renders mixed-pool quotas, countdowns, disabled buckets, remaining_amount, and new agy 1.6.1 widgets', () => {
    const futureGemini = new Date(Date.now() + (2 * 3600 + 20 * 60) * 1000).toISOString();
    const futureWeeklyG = new Date(Date.now() + (4 * 86400 + 17 * 3600) * 1000).toISOString();
    const futureWeeklyC = new Date(Date.now() + (5 * 86400 + 13 * 3600) * 1000).toISOString();

    const mixedCtx = createMockContext({
      style: { labels: 'compact' },
      quota: {
        availablePercentage: 57.12,
        entries: [
          { pool: 'gemini', label: 'Gemini', remaining_percentage: 57.12, reset_time: futureGemini },
          { pool: '3p', label: 'Claude', remaining_percentage: 100 }
        ],
        weeklyEntries: [
          { pool: 'gemini', label: 'Gemini', remaining_percentage: 31.51, reset_time: futureWeeklyG },
          { pool: '3p', label: 'Claude', remaining_percentage: 50, reset_time: futureWeeklyC }
        ]
      }
    });

    const hourly = defaultWidgetRegistry.renderWidget('quota', mixedCtx) as any;
    expect(hourly.rawText).toBe('hourly Gemini 57% · Claude 100%');
    expect(hourly.formattedText.replace(/\x1b\[[0-9;]*m/g, '')).toBe(hourly.rawText);

    const reset = defaultWidgetRegistry.renderWidget('quota-reset-countdown', mixedCtx) as any;
    expect(reset.rawText).toMatch(/^reset Gemini 2h (19|20)m$/);
    expect(reset.rawText).not.toContain('Claude');

    const weekly = defaultWidgetRegistry.renderWidget('quota-weekly', mixedCtx) as any;
    expect(weekly.rawText).toBe('weekly Gemini 31% · Claude 50%');

    const weeklyReset = defaultWidgetRegistry.renderWidget('quota-weekly-countdown', mixedCtx) as any;
    expect(weeklyReset.rawText).toMatch(/^weekly-reset Gemini 4d 1[67]h · Claude 5d 1[23]h$/);

    // Disabled and remaining_amount buckets in parseMetaQuota + quotaWidget
    const parsedDisabled = parseMetaQuota({
      quota: {
        'gemini-5h': { disabled: true },
        '3p-5h': { remaining_amount: 42 }
      }
    });
    expect(parsedDisabled?.models?.gemini?.disabled).toBe(true);
    expect(parsedDisabled?.models?.gemini?.remaining_percentage).toBe(0);
    expect(parsedDisabled?.models?.['3p']?.remaining_amount).toBe(42);

    const disabledCtx = createMockContext({
      style: { labels: 'compact' },
      quota: {
        availablePercentage: 0,
        entries: [{ pool: 'gemini', label: 'Gemini', remaining_percentage: 0, disabled: true }]
      }
    });
    expect((defaultWidgetRegistry.renderWidget('quota', disabledCtx) as any).rawText).toBe('hourly disabled');

    // Untouched 100% buckets with no reset_time show "5h" / "7d" instead of "N/A"
    const untouchedCtx = createMockContext({
      style: { labels: 'compact' },
      quota: { availablePercentage: 100, weeklyPercentageGemini: 100 },
      quotaCache: {
        models: { claude37sonnet: { remaining_percentage: 100 } },
        weekly: { '3p': { remaining_percentage: 100 } }
      }
    });
    expect((defaultWidgetRegistry.renderWidget('quota-reset-countdown', untouchedCtx) as any).rawText).toBe('reset 5h');
    expect((defaultWidgetRegistry.renderWidget('quota-weekly-countdown', untouchedCtx) as any).rawText).toBe('weekly-reset 7d');

    // New agy 1.6.1 opt-in widgets return isEmpty when omitted and format cleanly when present
    const emptyCtx = createMockContext({ meta: {} });
    expect((defaultWidgetRegistry.renderWidget('session-cost', emptyCtx) as any).isEmpty).toBe(true);
    expect((defaultWidgetRegistry.renderWidget('vim-mode', emptyCtx) as any).isEmpty).toBe(true);
    expect((defaultWidgetRegistry.renderWidget('conversation-title', emptyCtx) as any).isEmpty).toBe(true);

    const fullCtx = createMockContext({
      style: { labels: 'compact' },
      meta: {
        task_count: 4,
        workspace: { current_dir: '/tmp/ws/my-repo' },
        context_window: { remaining_percentage: 75 },
        cost: { total_usd: 0.4213, estimated: true },
        vim: { mode: 'INSERT' },
        conversation_title: 'Investigate Orchestrator quota buckets and rounding behavior'
      }
    });
    expect((defaultWidgetRegistry.renderWidget('background-tasks', fullCtx) as any).value).toBe('4');
    expect((defaultWidgetRegistry.renderWidget('project-path', fullCtx) as any).value).toBe('my-repo');
    expect((defaultWidgetRegistry.renderWidget('context-used', fullCtx) as any).value).toBe('25.0%');
    expect((defaultWidgetRegistry.renderWidget('session-cost', fullCtx) as any).rawText).toBe('cost ~$0.42');
    expect((defaultWidgetRegistry.renderWidget('vim-mode', fullCtx) as any).rawText).toBe('INSERT');
    expect((defaultWidgetRegistry.renderWidget('conversation-title', fullCtx) as any).value.length).toBeLessThanOrEqual(32);
  });
});
