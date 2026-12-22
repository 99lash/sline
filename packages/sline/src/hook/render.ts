import {
  loadConfig,
  smartWrap,
  defaultWidgetRegistry,
  defaultThemeRegistry,
  createTranslator,
  getSeparator,
  resolveModelQuota,
  resolveWeeklyQuota,
  resolveQuotaPools,
  resolvePoolQuotaEntry,
  formatMixedQuotaRows,
  isOrchestratorModel,
  parseMetaQuota,
  type AgenticSessionMeta,
  type OrchestratorConfig,
  type QuotaPoolEntry,
  type RenderContext,
  type SlineConfig,
  type WidgetContext,
  type QuotaCacheData
} from '@sline/core';
import { readStdinAsync } from './stdin.js';
import {
  readQuotaCache,
  writeQuotaCache,
  readContextCache,
  writeContextCache,
  readAccountCache,
  writeAccountCache,
  readAgyOrchestratorConfig
} from './cache.js';
import { getGitStatus } from './git.js';
import { getCliMemoryMB } from './memory.js';
import { triggerQuotaUpdateIfNeeded, formatResetTime } from './scraper.js';

/**
 * Resolves fallback model name from meta or defaults to 'Gemini 3.5 Flash (High)'.
 */
function resolveModelName(meta?: AgenticSessionMeta): string {
  if (!meta) return 'Gemini 3.5 Flash (High)';
  const rawModel: unknown = (meta as Record<string, unknown>).model;
  if (typeof rawModel === 'string' && rawModel.trim().length > 0) {
    return rawModel;
  }
  if (rawModel && typeof rawModel === 'object') {
    const rec = rawModel as Record<string, unknown>;
    for (const key of ['display_name', 'displayName', 'name', 'id']) {
      const val = rec[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        return val;
      }
    }
  }
  return 'Gemini 3.5 Flash (High)';
}

const MIXED_QUOTA_WIDGET_IDS = new Set([
  'quota',
  'quota-reset-countdown',
  'quota-weekly',
  'quota-weekly-countdown'
]);

function renderMixedRowsIfNeeded(
  renderContext: RenderContext,
  config: SlineConfig,
  lang: WidgetContext['language'],
  theme: ReturnType<typeof defaultThemeRegistry.getOrDefault>,
  t: ReturnType<typeof createTranslator>
): string[] {
  const entries = renderContext.quota?.entries;
  if (!entries || entries.length <= 1) return [];
  const enabledIds = new Set(config.widgets.filter(w => w.enabled).map(w => w.id));
  const showHourly = enabledIds.has('quota');
  const showWeekly = enabledIds.has('quota-weekly');
  if (!showHourly && !showWeekly) return [];
  const widgetCfg = config.widgets.find(w => w.enabled && w.id === 'quota')
    ?? config.widgets.find(w => w.enabled && w.id === 'quota-weekly')!;
  const widgetContext: WidgetContext = {
    ...renderContext,
    widgetConfig: widgetCfg,
    style: config.style ?? config.presets?.[config.activePreset]?.style,
    language: lang,
    t,
    theme
  };
  return formatMixedQuotaRows(widgetContext, {
    showHourly,
    showWeekly,
    showReset: enabledIds.has('quota-reset-countdown'),
    showWeeklyReset: enabledIds.has('quota-weekly-countdown')
  });
}

function insertMixedRows(wrappedLines: string[], mixedRows: string[]): string[] {
  if (mixedRows.length === 0) return wrappedLines;
  if (wrappedLines.length === 0) return mixedRows;
  return [wrappedLines[0]!, ...mixedRows, ...wrappedLines.slice(1)];
}

function buildQuotaSnapshotFields(
  fallbackModel: string,
  cache: QuotaCacheData | null,
  orchestrator?: OrchestratorConfig
): {
  availablePercentage: number;
  resetCountdownHuman?: string;
  weeklyPercentageGemini?: number;
  weeklyPercentage3p?: number;
  weeklyResetCountdownHuman?: string;
  entries?: QuotaPoolEntry[];
  weeklyEntries?: QuotaPoolEntry[];
} {
  const pools = resolveQuotaPools(fallbackModel, orchestrator);
  if (pools.length > 1) {
    const entries: QuotaPoolEntry[] = pools.map(({ pool, label }) => {
      const snap = resolvePoolQuotaEntry(pool, '5h', cache) || { remaining_percentage: 100, refreshes_in: '' };
      return {
        pool,
        label,
        remaining_percentage: snap.remaining_percentage,
        ...(snap.reset_time ? { reset_time: snap.reset_time } : {}),
        ...(snap.refreshes_in ? { refreshes_in: snap.refreshes_in } : {}),
        ...(snap.disabled ? { disabled: true } : {}),
        ...(snap.remaining_amount !== undefined ? { remaining_amount: snap.remaining_amount } : {})
      };
    });
    const weeklyEntries: QuotaPoolEntry[] = pools.map(({ pool, label }) => {
      const snap = resolvePoolQuotaEntry(pool, 'weekly', cache) || { remaining_percentage: 100, refreshes_in: '' };
      return {
        pool,
        label,
        remaining_percentage: snap.remaining_percentage,
        ...(snap.reset_time ? { reset_time: snap.reset_time } : {}),
        ...(snap.refreshes_in ? { refreshes_in: snap.refreshes_in } : {}),
        ...(snap.disabled ? { disabled: true } : {}),
        ...(snap.remaining_amount !== undefined ? { remaining_amount: snap.remaining_amount } : {})
      };
    });

    const activeHourly = entries.filter(e => !e.disabled);
    const activeWeekly = weeklyEntries.filter(e => !e.disabled);
    const minHourly = activeHourly.length > 0
      ? activeHourly.reduce((min, e) => (e.remaining_percentage < min.remaining_percentage ? e : min))
      : entries[0]!;
    const minWeekly = activeWeekly.length > 0
      ? activeWeekly.reduce((min, e) => (e.remaining_percentage < min.remaining_percentage ? e : min))
      : weeklyEntries[0]!;

    return {
      availablePercentage: minHourly.remaining_percentage,
      resetCountdownHuman: (minHourly.reset_time ? formatResetTime(minHourly.reset_time) : null) || minHourly.refreshes_in,
      weeklyPercentageGemini: weeklyEntries.find(e => e.pool === 'gemini')?.remaining_percentage ?? minWeekly.remaining_percentage,
      weeklyPercentage3p: weeklyEntries.find(e => e.pool === '3p')?.remaining_percentage ?? minWeekly.remaining_percentage,
      weeklyResetCountdownHuman: (minWeekly.reset_time ? formatResetTime(minWeekly.reset_time) : null) || minWeekly.refreshes_in,
      entries,
      weeklyEntries
    };
  }

  const quotaInfo = resolveModelQuota(fallbackModel, cache, orchestrator);
  const weeklyInfo = resolveWeeklyQuota(fallbackModel, cache, orchestrator);
  const singlePool = pools[0];
  const entries: QuotaPoolEntry[] | undefined = singlePool
    ? [{
        pool: singlePool.pool,
        label: singlePool.label,
        remaining_percentage: quotaInfo.remaining_percentage,
        ...(quotaInfo.reset_time ? { reset_time: quotaInfo.reset_time } : {}),
        ...(quotaInfo.refreshes_in ? { refreshes_in: quotaInfo.refreshes_in } : {}),
        ...(quotaInfo.disabled ? { disabled: true } : {}),
        ...(quotaInfo.remaining_amount !== undefined ? { remaining_amount: quotaInfo.remaining_amount } : {})
      }]
    : undefined;
  const weeklyEntries: QuotaPoolEntry[] | undefined = singlePool
    ? [{
        pool: singlePool.pool,
        label: singlePool.label,
        remaining_percentage: weeklyInfo.remaining_percentage,
        ...(weeklyInfo.reset_time ? { reset_time: weeklyInfo.reset_time } : {}),
        ...(weeklyInfo.refreshes_in ? { refreshes_in: weeklyInfo.refreshes_in } : {}),
        ...(weeklyInfo.disabled ? { disabled: true } : {}),
        ...(weeklyInfo.remaining_amount !== undefined ? { remaining_amount: weeklyInfo.remaining_amount } : {})
      }]
    : undefined;

  return {
    availablePercentage: quotaInfo.remaining_percentage,
    resetCountdownHuman: (quotaInfo.reset_time ? formatResetTime(quotaInfo.reset_time) : null) || quotaInfo.refreshes_in,
    weeklyPercentageGemini: weeklyInfo.remaining_percentage,
    weeklyPercentage3p: weeklyInfo.remaining_percentage,
    weeklyResetCountdownHuman: (weeklyInfo.reset_time ? formatResetTime(weeklyInfo.reset_time) : null) || weeklyInfo.refreshes_in,
    ...(entries ? { entries } : {}),
    ...(weeklyEntries ? { weeklyEntries } : {})
  };
}

/**
 * Main hook rendering execution loop (<15ms budget).
 */
export async function renderHook(metaOverride?: AgenticSessionMeta, configOverride?: SlineConfig): Promise<string> {
  if (process.env.DISABLE_QUOTA_HOOK === '1') {
    return '';
  }

  let meta: AgenticSessionMeta = metaOverride || {};
  let fallbackModel = 'Gemini 3.5 Flash (High)';

  try {
    if (!metaOverride) {
      meta = await readStdinAsync({ timeoutMs: 50 });
    }

    fallbackModel = resolveModelName(meta);

    const config: SlineConfig = configOverride || loadConfig();
    const termWidth = Math.max(20, meta?.terminal_width || process.stdout.columns || 80);

    // Fallback shortcut prompt if widgets are missing or empty
    if (!config || !Array.isArray(config.widgets) || config.widgets.length === 0) {
      return `? for shortcuts | ${fallbackModel}`;
    }

    // Parse meta.quota / meta.email / meta.plan_tier if present in live stdin meta
    const metaCache = parseMetaQuota(meta);
    let cache: QuotaCacheData | null = readQuotaCache();

    if (metaCache) {
      cache = {
        ...(cache || {}),
        ...metaCache,
        models: metaCache.models ?? cache?.models,
        weekly: metaCache.weekly ?? cache?.weekly,
        updatedAt: Date.now()
      };
      writeQuotaCache(cache);
    } else {
      triggerQuotaUpdateIfNeeded(cache);
    }

    const lang = config.language || 'en';
    const theme = defaultThemeRegistry.getOrDefault(config.theme);
    const t = createTranslator(lang);

    const convId = (meta?.conversation_id || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
    const projectPath =
      meta?.workspace?.current_dir ||
      meta?.workspace?.project_dir ||
      meta?.project?.path ||
      (typeof meta?.cwd === 'string' ? meta.cwd : process.cwd());

    // Only attach orchestrator config for Orchestrator models so stale settings.json never leaks onto standalone models
    const orchestrator = isOrchestratorModel(fallbackModel)
      ? (meta?.orchestrator ?? readAgyOrchestratorConfig())
      : undefined;

    // Fast metric resolutions
    const quotaFields = buildQuotaSnapshotFields(fallbackModel, cache, orchestrator);
    const gitInfo = meta?.vcs?.branch
      ? {
          branch: meta.vcs.branch,
          dirty: meta.vcs.dirty ?? meta.vcs.isDirty ?? false,
          isDirty: meta.vcs.dirty ?? meta.vcs.isDirty ?? false,
          vcsType: meta.vcs.vcsType || meta.vcs.type || 'git'
        }
      : getGitStatus(projectPath, lang);
    const memMb = getCliMemoryMB();

    // Context token calculations and persistent session cache
    const ctxWindow = meta?.context_window || {};
    let totalInput = ctxWindow.total_input_tokens || 0;
    let totalOutput = ctxWindow.total_output_tokens || 0;
    let usedPct = ctxWindow.used_percentage || 0;
    const hasRemainingPct = typeof ctxWindow.remaining_percentage === 'number' && Number.isFinite(ctxWindow.remaining_percentage);
    if (!usedPct && hasRemainingPct) {
      usedPct = Math.max(0, Math.min(100, 100 - ctxWindow.remaining_percentage!));
    }
    let contextSize = ctxWindow.context_window_size || 1048576;

    if (totalInput === 0 && totalOutput === 0 && usedPct === 0 && !hasRemainingPct) {
      const cachedCtx = readContextCache(convId);
      if (cachedCtx) {
        totalInput = cachedCtx.total_input_tokens;
        totalOutput = cachedCtx.total_output_tokens;
        usedPct = cachedCtx.used_percentage;
        contextSize = cachedCtx.context_window_size || contextSize;
      }
    } else {
      writeContextCache(convId, {
        total_input_tokens: totalInput,
        total_output_tokens: totalOutput,
        used_percentage: usedPct,
        context_window_size: contextSize
      });
    }

    // Account metadata - prioritize live meta over cache
    const cachedAccount = readAccountCache();
    const email = meta?.email || meta?.account?.email || cache?.email || cachedAccount.email || 'developer@example.com';
    const planTier = meta?.plan_tier || meta?.account?.plan_tier || cache?.planTier || cachedAccount.planTier || 'Pro';

    if (meta?.email || meta?.account?.email || meta?.plan_tier || meta?.account?.plan_tier) {
      writeAccountCache({
        email: meta.email || meta.account?.email || cachedAccount.email,
        planTier: meta.plan_tier || meta.account?.plan_tier || cachedAccount.planTier
      });
    }

    // Agent metrics resolution
    const pendingCount = typeof meta?.pending_input_count === 'number'
      ? meta.pending_input_count
      : (typeof meta?.pending_input === 'number'
          ? meta.pending_input
          : (typeof meta?.pending_inputs === 'number' ? meta.pending_inputs : 0));

    const bgTasksCount = typeof meta?.task_count === 'number'
      ? meta.task_count
      : (typeof meta?.background_tasks_count === 'number'
          ? meta.background_tasks_count
          : (typeof meta?.background_tasks === 'number'
              ? meta.background_tasks
              : (Array.isArray(meta?.background_tasks)
                  ? meta.background_tasks.length
                  : (typeof meta?.background_jobs === 'number' ? meta.background_jobs : 0))));

    const subagentsCount = typeof meta?.subagents_count === 'number'
      ? meta.subagents_count
      : (typeof meta?.active_subagents === 'number'
          ? meta.active_subagents
          : (typeof meta?.subagents === 'number'
              ? meta.subagents
              : (Array.isArray(meta?.subagents)
                  ? meta.subagents.filter(s => s && s.status !== 'completed' && s.status !== 'failed').length
                  : 0)));

    const artifactsCount = typeof meta?.artifacts_count === 'number'
      ? meta.artifacts_count
      : (typeof meta?.artifact_count === 'number'
          ? meta.artifact_count
          : (typeof meta?.artifacts === 'number'
              ? meta.artifacts
              : (Array.isArray(meta?.artifacts) ? meta.artifacts.length : 0)));

    const agentState = (meta?.agent_state as any) || 'idle';
    const agentProfile = typeof meta?.agent === 'string'
      ? meta.agent
      : (meta?.agent?.name || meta?.agent?.display_name || meta?.agent?.profile || 'Default');

    const sandboxStatus = typeof meta?.sandbox === 'string'
      ? meta.sandbox
      : (meta?.sandbox?.enabled ? (meta?.sandbox?.allow_network ? 'on (net)' : 'on (no-net)') : 'off');

    const mode = (meta?.mode as any) || (meta?.cycle_mode as any) || 'Default';

    const systemMetrics = {
      rssMemoryMB: memMb,
      processRssBytes: memMb * 1024 * 1024,
      processRssMb: memMb,
      gitBranch: gitInfo.branch,
      gitDirty: gitInfo.dirty,
      cliVersion: meta?.version || '1.0.0',
      conversationId: convId.slice(0, 8),
      projectPath,
      projectFullPath: projectPath,
      pendingInputCount: pendingCount,
      backgroundTasksCount: bgTasksCount,
      subagentsCount: subagentsCount,
      artifactsCount: artifactsCount
    };

    const renderContext: RenderContext = {
      meta,
      orchestrator,
      quotaCache: cache,
      systemMetrics,
      model: { displayName: fallbackModel, name: fallbackModel, display_name: fallbackModel },
      quota: {
        ...quotaFields,
        planTier,
        accountEmail: email
      },
      metrics: {
        contextUsedPercentage: usedPct,
        inputTokens: totalInput,
        outputTokens: totalOutput,
        totalTokens: totalInput + totalOutput,
        contextWindowSize: contextSize
      },
      git: gitInfo,
      agent: {
        state: agentState,
        profile: agentProfile,
        sandbox: sandboxStatus as any,
        toolConfirmationPending: Boolean(meta?.tool_confirmation_pending),
        pendingInputsCount: pendingCount,
        backgroundTasksCount: bgTasksCount,
        subagentsCount: subagentsCount,
        artifactsCount: artifactsCount,
        mode
      },
      system: systemMetrics,
      config,
      terminalWidth: termWidth
    };

    // Render active widgets
    const mixedRows = renderMixedRowsIfNeeded(renderContext, config, lang, theme, t);
    const badges: string[] = [];
    for (const widgetCfg of config.widgets) {
      if (!widgetCfg.enabled) continue;
      if (mixedRows.length > 0 && MIXED_QUOTA_WIDGET_IDS.has(widgetCfg.id)) continue;

      if (widgetCfg.id === 'n' || widgetCfg.id === 'newline') {
        badges.push('newline');
        continue;
      }

      const widgetContext: WidgetContext = {
        ...renderContext,
        widgetConfig: widgetCfg,
        style: config.style ?? config.presets?.[config.activePreset]?.style,
        language: lang,
        t,
        theme
      };

      const rendered = defaultWidgetRegistry.renderWidget(widgetCfg.id, widgetContext, widgetCfg);
      const res = rendered instanceof Promise ? await rendered : rendered;
      if (res && !res.isEmpty && res.formattedText) {
        badges.push(res.formattedText);
      }
    }

    if (badges.length === 0 && mixedRows.length === 0) {
      return `? for shortcuts | ${fallbackModel}`;
    }

    const sepDef = getSeparator(config.separator);
    const sepStr = sepDef ? sepDef.left : ' │ ';

    const wrappedLines = badges.length > 0
      ? smartWrap(badges, {
          termWidth,
          separator: sepStr,
          mode: config.wrapping?.mode || 'smart-wrap',
          spread: meta?.spread ?? false
        })
      : [];

    return insertMixedRows(wrappedLines, mixedRows).join('\n');
  } catch (_err) {
    return `? for shortcuts | ${fallbackModel}`;
  }
}

export interface RenderOptions {
  spread?: boolean;
}

/**
 * Convenience alias for rendering statusline with explicit config and metadata.
 */
export async function renderStatusline(
  config?: SlineConfig,
  meta?: AgenticSessionMeta,
  options?: RenderOptions
): Promise<string> {
  const mergedMeta = options?.spread !== undefined ? { ...meta, spread: options.spread } : meta;
  return renderHook(mergedMeta, config);
}

/**
 * Synchronous statusline rendering helper for fast preview.
 */
export function renderStatuslineSync(
  config: SlineConfig,
  meta?: AgenticSessionMeta,
  options?: { spread?: boolean }
): string {
  const fallbackModel = resolveModelName(meta);
  try {
    const metaCache = parseMetaQuota(meta);
    const diskCache = readQuotaCache();
    const cache = metaCache ? {
      ...(diskCache || {}),
      ...metaCache,
      models: metaCache.models ?? diskCache?.models,
      weekly: metaCache.weekly ?? diskCache?.weekly
    } : diskCache;

    const lang = config.language || 'en';
    const theme = defaultThemeRegistry.getOrDefault(config.theme);
    const t = createTranslator(lang);
    const termWidth = Math.max(20, meta?.terminal_width || 80);

    const orchestrator = isOrchestratorModel(fallbackModel)
      ? (meta?.orchestrator ?? readAgyOrchestratorConfig())
      : undefined;
    const quotaFields = buildQuotaSnapshotFields(fallbackModel, cache, orchestrator);
    const email = meta?.email || meta?.account?.email || cache?.email || 'developer@example.com';
    const planTier = meta?.plan_tier || meta?.account?.plan_tier || cache?.planTier || 'Pro';

    const systemMetrics = {
      rssMemoryMB: 128,
      processRssBytes: 128 * 1024 * 1024,
      processRssMb: 128,
      gitBranch: 'main',
      gitDirty: false,
      cliVersion: '1.0.0',
      conversationId: 'mock1234',
      projectPath: process.cwd(),
      projectFullPath: process.cwd(),
      pendingInputCount: 0,
      backgroundTasksCount: 0,
      subagentsCount: 0,
      artifactsCount: 0
    };

    const renderContext: RenderContext = {
      meta: meta || {},
      orchestrator,
      quotaCache: cache,
      systemMetrics,
      model: { displayName: fallbackModel, name: fallbackModel, display_name: fallbackModel },
      quota: {
        ...quotaFields,
        planTier,
        accountEmail: email
      },
      metrics: {
        contextUsedPercentage: 42,
        inputTokens: 12000,
        outputTokens: 4500,
        totalTokens: 16500,
        contextWindowSize: 1048576
      },
      git: { branch: 'main', dirty: false, vcsType: 'git' },
      agent: {
        state: 'working',
        profile: 'Default',
        sandbox: 'off',
        toolConfirmationPending: false,
        pendingInputsCount: 0,
        backgroundTasksCount: 0,
        subagentsCount: 0,
        artifactsCount: 0,
        mode: 'Default'
      },
      system: systemMetrics,
      config,
      terminalWidth: termWidth
    };

    const mixedRows = renderMixedRowsIfNeeded(renderContext, config, lang, theme, t);
    const badges: string[] = [];
    for (const widgetCfg of config.widgets) {
      if (!widgetCfg.enabled) continue;
      if (mixedRows.length > 0 && MIXED_QUOTA_WIDGET_IDS.has(widgetCfg.id)) continue;
      if (widgetCfg.id === 'n' || widgetCfg.id === 'newline') {
        badges.push('newline');
        continue;
      }
      const widgetContext: WidgetContext = {
        ...renderContext,
        widgetConfig: widgetCfg,
        style: config.style ?? config.presets?.[config.activePreset]?.style,
        language: lang,
        t,
        theme
      };
      const rendered = defaultWidgetRegistry.renderWidget(widgetCfg.id, widgetContext, widgetCfg);
      if (rendered && !(rendered instanceof Promise) && !rendered.isEmpty && rendered.formattedText) {
        badges.push(rendered.formattedText);
      }
    }

    if (badges.length === 0 && mixedRows.length === 0) return `? for shortcuts | ${fallbackModel}`;

    const sepDef = getSeparator(config.separator);
    const sepStr = sepDef ? sepDef.left : ' │ ';
    const wrappedLines = badges.length > 0
      ? smartWrap(badges, {
          termWidth,
          separator: sepStr,
          mode: config.wrapping?.mode || 'smart-wrap',
          spread: options?.spread ?? meta?.spread ?? false
        })
      : [];
    return insertMixedRows(wrappedLines, mixedRows).join('\n');
  } catch {
    return `? for shortcuts | ${fallbackModel}`;
  }
}

/**
 * CLI execution entry point for standalone hook script.
 */
export async function main() {
  try {
    const output = await renderHook();
    if (output) {
      console.log(output);
    }
  } catch {
    console.log('? for shortcuts | Gemini 3.5 Flash (High)');
  }
  process.exit(0);
}

// Auto-run when executed as script
if (process.argv[1] && process.argv[1].endsWith('sline-render.mjs')) {
  main();
}
