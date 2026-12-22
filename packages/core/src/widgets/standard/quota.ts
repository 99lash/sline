import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import type {
  ModelQuotaSnapshot,
  QuotaCacheData,
  WeeklyQuotaSnapshot,
  AgenticSessionMeta,
  OrchestratorConfig,
  QuotaPoolEntry
} from '../../types/context.js';
import { isOrchestratorModel, resolveFallbackModel } from './model.js';
import { ANSI_BOLD, ANSI_RESET, getModelVendorColor, getPercentageColor, getPercentageColorHex } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';
import { formatMeter, formatStyledMeter, resolveWidgetStyle } from '../../formatters/meters.js';
import { formatResetTime } from '../../formatters/time.js';

export function normalizeModelName(name: string): string {
  return (typeof name === 'string' ? name : '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

const THREE_P_POOL_TOKENS = ['claude', 'gpt', 'o1', 'o3', 'sonnet', 'haiku', 'opus', '3p'] as const;
const GEMINI_POOL_TOKENS = ['gemini', 'neon', 'carbon', 'helium', 'hydrogen', 'orchestrator'] as const;

/**
 * Detects whether a model or quota key belongs to the 'gemini' or '3p' quota pool.
 */
export function detectQuotaPool(modelName: string): 'gemini' | '3p' | null {
  const norm = normalizeModelName(modelName);
  if (!norm) return null;
  if (THREE_P_POOL_TOKENS.some(token => norm.includes(token))) {
    return '3p';
  }
  if (GEMINI_POOL_TOKENS.some(token => norm.includes(token))) {
    return 'gemini';
  }
  return null;
}

export function getPoolLabel(pool: 'gemini' | '3p', sourceModelName?: string): string {
  if (pool === 'gemini') return 'Gemini';
  const norm = normalizeModelName(sourceModelName || '');
  if (norm.includes('gpt') || norm.includes('o1') || norm.includes('o3') || norm.includes('openai')) {
    return 'GPT';
  }
  return 'Claude';
}

export function resolveQuotaPools(
  modelName: string,
  orchestrator?: OrchestratorConfig
): Array<{ pool: 'gemini' | '3p'; label: string }> {
  const planner = orchestrator?.planner?.trim();
  const executor = orchestrator?.executor?.trim();
  if (isOrchestratorModel(modelName) && (planner || executor)) {
    const plannerSource = planner || modelName;
    const plannerPool = detectQuotaPool(plannerSource) ?? 'gemini';
    const pools: Array<{ pool: 'gemini' | '3p'; label: string }> = [
      { pool: plannerPool, label: getPoolLabel(plannerPool, plannerSource) }
    ];
    if (executor) {
      const executorPool = detectQuotaPool(executor);
      if (executorPool && executorPool !== plannerPool) {
        pools.push({ pool: executorPool, label: getPoolLabel(executorPool, executor) });
      }
    }
    return pools;
  }
  const pool = detectQuotaPool(modelName);
  if (!pool) return [];
  return [{ pool, label: getPoolLabel(pool, modelName) }];
}

/**
 * Parses live quota, email, and plan tier from Antigravity CLI stdin session meta.
 */
export function parseMetaQuota(meta?: AgenticSessionMeta | null): QuotaCacheData | null {
  if (!meta || typeof meta !== 'object') return null;

  const rawQuota = meta.quota;
  const email = meta.email || meta.account?.email;
  const planTier = meta.plan_tier || meta.account?.plan_tier;

  const hasQuota = rawQuota && typeof rawQuota === 'object' && Object.keys(rawQuota).length > 0;
  if (!hasQuota && !email && !planTier) {
    return null;
  }

  const models: Record<string, ModelQuotaSnapshot> = {};
  const weekly: Record<string, WeeklyQuotaSnapshot> = {};

  if (hasQuota) {
    for (const [key, val] of Object.entries(rawQuota as Record<string, any>)) {
      if (!val || typeof val !== 'object') continue;

      const normKey = key.toLowerCase().replace(/[^a-z0-9]+/g, '');
      let reset_time: string | undefined = val.reset_time || val.resetTime || val.resetTimestamp || val.reset_timestamp;
      if (!reset_time && typeof val.reset_in_seconds === 'number' && val.reset_in_seconds > 0) {
        reset_time = new Date(Date.now() + val.reset_in_seconds * 1000).toISOString();
      }
      const refreshes_in = reset_time ? formatResetTime(reset_time) : '';

      let snapshot: ModelQuotaSnapshot;
      if (val.disabled === true) {
        snapshot = {
          remaining_percentage: 0,
          disabled: true,
          ...(reset_time ? { reset_time: String(reset_time) } : {}),
          ...(refreshes_in ? { refreshes_in } : {})
        };
      } else if (
        typeof val.remaining_amount === 'number' &&
        val.remaining_percentage === undefined &&
        val.remainingPercentage === undefined &&
        val.remaining_fraction === undefined &&
        val.remainingFraction === undefined &&
        val.remaining === undefined
      ) {
        snapshot = {
          remaining_amount: val.remaining_amount,
          remaining_percentage: val.remaining_amount > 0 ? 100 : 0,
          ...(reset_time ? { reset_time: String(reset_time) } : {}),
          ...(refreshes_in ? { refreshes_in } : {})
        };
      } else {
        let fraction = 1;
        if (val.remaining_percentage !== undefined) {
          fraction = parseFloat(val.remaining_percentage) > 1 ? parseFloat(val.remaining_percentage) / 100 : parseFloat(val.remaining_percentage);
        } else if (val.remainingPercentage !== undefined) {
          fraction = parseFloat(val.remainingPercentage) > 1 ? parseFloat(val.remainingPercentage) / 100 : parseFloat(val.remainingPercentage);
        } else if (val.remaining_fraction !== undefined) {
          fraction = parseFloat(val.remaining_fraction);
        } else if (val.remainingFraction !== undefined) {
          fraction = parseFloat(val.remainingFraction);
        } else if (val.remaining !== undefined) {
          fraction = parseFloat(val.remaining) > 1 ? parseFloat(val.remaining) / 100 : parseFloat(val.remaining);
        } else if (val.reset_time || val.resetTime || val.reset_in_seconds) {
          fraction = 0;
        }

        const remaining_percentage = Math.max(0, Math.min(100, fraction > 1 ? fraction : fraction * 100));
        snapshot = {
          remaining_percentage,
          ...(reset_time ? { reset_time: String(reset_time) } : {}),
          ...(refreshes_in ? { refreshes_in } : {})
        };
      }

      if (normKey.includes('weekly') || normKey.includes('7d')) {
        const pool = detectQuotaPool(normKey) === '3p' ? '3p' : 'gemini';
        weekly[pool] = snapshot;
        weekly[normKey] = snapshot;
      } else {
        models[normKey] = snapshot;
        if (normKey.includes('gemini') || normKey === '5h') {
          models['gemini'] = snapshot;
        }
        if (detectQuotaPool(normKey) === '3p') {
          models['3p'] = snapshot;
        }
      }
    }

    const rawModel = meta.model;
    const modelName = typeof rawModel === 'string'
      ? rawModel
      : (typeof rawModel === 'object' && rawModel !== null
          ? (rawModel.display_name || rawModel.displayName || rawModel.name || rawModel.id || '')
          : '');
    const currentModelNorm = normalizeModelName(modelName);
    if (currentModelNorm) {
      const plannerPool = meta.orchestrator?.planner?.trim()
        ? detectQuotaPool(meta.orchestrator.planner)
        : null;
      const pool = plannerPool
        ?? detectQuotaPool(modelName)
        ?? (typeof rawModel === 'object' && rawModel !== null && typeof rawModel.id === 'string'
          ? detectQuotaPool(rawModel.id)
          : null);
      if (pool && models[pool]) {
        models[currentModelNorm] = models[pool];
      }
    }
  }

  return {
    models: Object.keys(models).length > 0 ? models : undefined,
    weekly: Object.keys(weekly).length > 0 ? weekly : undefined,
    updatedAt: Date.now(),
    ...(email ? { email: String(email) } : {}),
    ...(planTier ? { planTier: String(planTier) } : {})
  };
}

export function resolvePoolQuotaEntry(
  pool: 'gemini' | '3p',
  kind: '5h' | 'weekly',
  cache?: QuotaCacheData | null
): ModelQuotaSnapshot | WeeklyQuotaSnapshot | null {
  if (!cache) return null;
  if (kind === 'weekly') {
    const section = cache.weekly;
    if (!section) return null;
    const poolKeys = pool === 'gemini'
      ? ['gemini', 'geminiweekly', 'gemini-weekly']
      : ['3p', '3pweekly', '3p-weekly'];
    for (const key of poolKeys) {
      if (section[key]) return section[key]!;
    }
    let minEntry: WeeklyQuotaSnapshot | null = null;
    for (const key in section) {
      if (detectQuotaPool(key) === pool) {
        const entry = section[key]!;
        if (!minEntry || entry.remaining_percentage < minEntry.remaining_percentage) {
          minEntry = entry;
        }
      }
    }
    return minEntry;
  }

  const section = cache.models;
  if (!section) return null;
  const poolKeys = pool === 'gemini'
    ? ['gemini', 'gemini5h', 'gemini-5h']
    : ['3p', '3p5h', '3p-5h', 'thirdparty'];
  for (const key of poolKeys) {
    if (section[key]) return section[key]!;
  }
  let minEntry: ModelQuotaSnapshot | null = null;
  for (const key in section) {
    if (detectQuotaPool(key) === pool) {
      const entry = section[key]!;
      if (!minEntry || entry.remaining_percentage < minEntry.remaining_percentage) {
        minEntry = entry;
      }
    }
  }
  return minEntry;
}

export function resolveModelQuota(
  fallbackModel: string,
  cache?: QuotaCacheData | null,
  orchestrator?: OrchestratorConfig
): ModelQuotaSnapshot {
  const normModel = normalizeModelName(fallbackModel);
  let modelQuota: ModelQuotaSnapshot | null = null;

  if (cache?.models) {
    const plannerOverride = isOrchestratorModel(fallbackModel) && Boolean(orchestrator?.planner?.trim());
    if (!plannerOverride) {
      if (cache.models[normModel]) {
        modelQuota = cache.models[normModel];
      } else {
        for (const k in cache.models) {
          if (normModel.includes(k) || k.includes(normModel)) {
            modelQuota = cache.models[k]!;
            break;
          }
        }
      }
    }

    if (!modelQuota) {
      const pool = plannerOverride
        ? (resolveQuotaPools(fallbackModel, orchestrator)[0]?.pool ?? detectQuotaPool(fallbackModel))
        : detectQuotaPool(fallbackModel);
      if (pool) {
        const poolEntry = resolvePoolQuotaEntry(pool, '5h', cache);
        if (poolEntry) {
          modelQuota = poolEntry;
        }
      }
    }

    if (!modelQuota) {
      const allKeys = Object.keys(cache.models);
      if (allKeys.length > 0) {
        const firstKey = allKeys[0]!;
        modelQuota = allKeys.reduce((min, k) => {
          const current = cache.models![k]!;
          return current.remaining_percentage < min.remaining_percentage ? current : min;
        }, cache.models[firstKey]!);
      }
    }
  }

  return modelQuota || { remaining_percentage: 100, refreshes_in: '' };
}

export function resolveWeeklyQuota(
  fallbackModel: string,
  cache?: QuotaCacheData | null,
  orchestrator?: OrchestratorConfig
): WeeklyQuotaSnapshot {
  const plannerOverride = isOrchestratorModel(fallbackModel) && Boolean(orchestrator?.planner?.trim());
  const pool = plannerOverride
    ? (resolveQuotaPools(fallbackModel, orchestrator)[0]?.pool ?? detectQuotaPool(fallbackModel))
    : detectQuotaPool(fallbackModel);

  if (pool && cache?.weekly) {
    const poolEntry = resolvePoolQuotaEntry(pool, 'weekly', cache);
    if (poolEntry) {
      return poolEntry;
    }
  }

  if (cache?.weekly) {
    const pools = Object.keys(cache.weekly);
    if (pools.length > 0) {
      let minPool = pools[0]!;
      for (const p of pools) {
        if (cache.weekly[p]!.remaining_percentage < cache.weekly[minPool]!.remaining_percentage) {
          minPool = p;
        }
      }
      return cache.weekly[minPool]!;
    }
  }

  return { remaining_percentage: 100, refreshes_in: '' };
}

export function formatQuotaEntryText(entry: QuotaPoolEntry): string {
  if (entry.disabled) return 'disabled';
  if (entry.remaining_amount !== undefined) return `${entry.remaining_amount}`;
  return formatMeter(entry.remaining_percentage, { style: 'text' });
}

function resolveResetLabel(
  pct: number,
  resetTime?: string,
  refreshesIn?: string,
  naLabel: string = 'N/A',
  fullLabel: string = '5h'
): string {
  const dynamicCountdown = resetTime ? formatResetTime(resetTime) : '';
  if (dynamicCountdown) return dynamicCountdown;
  if (refreshesIn) return refreshesIn;
  if (pct >= 100) return fullLabel;
  return naLabel;
}

/**
 * Formats Option C vendor-grouped quota rows for mixed-pool Orchestrator sessions.
 */
export function formatMixedQuotaRows(
  context: WidgetContext,
  options: { showHourly?: boolean; showWeekly?: boolean; showReset?: boolean; showWeeklyReset?: boolean } = {}
): string[] {
  const hourlyEntries = context.quota?.entries ?? [];
  const weeklyEntries = context.quota?.weeklyEntries ?? [];
  const pools = hourlyEntries.length > 0 ? hourlyEntries : weeklyEntries;
  if (pools.length <= 1) return [];

  const showHourly = options.showHourly !== false;
  const showWeekly = options.showWeekly !== false;
  const showReset = options.showReset !== false;
  const showWeeklyReset = options.showWeeklyReset !== false;
  if (!showHourly && !showWeekly) return [];

  const style = resolveWidgetStyle(context);
  const labelColor = hexToAnsiFg(context.theme.palette.label);
  const infoColor = hexToAnsiFg(context.theme.palette.tier1);
  const meterOptions = {
    style: style.meter,
    width: Math.min(style.meterWidth, 5),
    showPercentage: style.showPercentage,
  };
  const padWidth = Math.max(...pools.map(p => p.label.length));

  const formatWindow = (windowLabel: string, entry: QuotaPoolEntry, includeReset: boolean): string => {
    const winPrefix = `${labelColor}${windowLabel}${ANSI_RESET}`;
    if (entry.disabled) {
      return `${winPrefix} ${labelColor}disabled${ANSI_RESET}`;
    }
    if (entry.remaining_amount !== undefined) {
      const amt = `${getPercentageColor(entry.remaining_percentage, context.theme)}${ANSI_BOLD}${entry.remaining_amount}${ANSI_RESET}`;
      return `${winPrefix} ${amt}`;
    }
    const tierColor = `${getPercentageColor(entry.remaining_percentage, context.theme)}${ANSI_BOLD}`;
    const gauge = formatStyledMeter(entry.remaining_percentage, meterOptions, tierColor, labelColor, ANSI_RESET);
    if (!includeReset) {
      return `${winPrefix} ${gauge}`;
    }
    const resetText = resolveResetLabel(entry.remaining_percentage, entry.reset_time, entry.refreshes_in, '', windowLabel);
    return resetText
      ? `${winPrefix} ${gauge} ${labelColor}(${ANSI_RESET}${infoColor}${resetText}${ANSI_RESET}${labelColor})${ANSI_RESET}`
      : `${winPrefix} ${gauge}`;
  };

  return pools.map(poolMeta => {
    const hourly = hourlyEntries.find(e => e.pool === poolMeta.pool);
    const weekly = weeklyEntries.find(e => e.pool === poolMeta.pool);
    const vendorColor = getModelVendorColor(poolMeta.label, context.theme);
    const paddedLabel = poolMeta.label.padEnd(padWidth);
    const parts: string[] = [];
    if (showHourly && hourly) parts.push(formatWindow('5h', hourly, showReset));
    if (showWeekly && weekly) parts.push(formatWindow('7d', weekly, showWeeklyReset));
    return `${vendorColor}${ANSI_BOLD}${paddedLabel}${ANSI_RESET}  ${parts.join(` ${labelColor}·${ANSI_RESET} `)}`;
  });
}

export const quotaWidget: WidgetDefinition = {
  id: 'quota',
  displayName: 'Hourly Quota',
  description: '5-hour available quota percentage with 4-tier color grading',
  category: 'quota',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const model = resolveFallbackModel(context);
    const orchestrator = context.meta?.orchestrator ?? context.orchestrator;
    const labelColor = hexToAnsiFg(context.theme.palette.label);

    let label = '';
    if (style.labels === 'compact') {
      label = 'hourly';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota', 'Hourly Available:');
    }

    const entries = context.quota?.entries;
    if (entries && entries.length > 1) {
      const value = entries.map(e => `${e.label} ${formatQuotaEntryText(e)}`).join(' · ');
      const rawText = label ? `${label} ${value}` : value;
      const formattedEntries = entries.map(e => {
        const entryText = formatQuotaEntryText(e);
        const valueColor = e.disabled
          ? labelColor
          : `${getPercentageColor(e.remaining_percentage, context.theme)}${ANSI_BOLD}`;
        return `${labelColor}${e.label}${ANSI_RESET} ${valueColor}${entryText}${ANSI_RESET}`;
      }).join(' · ');
      const formattedText = label
        ? `${labelColor}${label}${ANSI_RESET} ${formattedEntries}`
        : formattedEntries;
      const active = entries.filter(e => !e.disabled);
      const pctForColor = active.length > 0
        ? Math.min(...active.map(e => e.remaining_percentage))
        : 0;
      return {
        id: 'quota',
        rawText,
        formattedText,
        label,
        value,
        color: getPercentageColorHex(pctForColor, context.theme.palette),
        isEmpty: false,
      };
    }

    const singleEntry = entries && entries.length === 1 ? entries[0] : undefined;
    if (singleEntry && (singleEntry.disabled || singleEntry.remaining_amount !== undefined)) {
      const value = formatQuotaEntryText(singleEntry);
      const rawText = label ? `${label} ${value}` : value;
      const valueColor = singleEntry.disabled
        ? labelColor
        : `${getPercentageColor(singleEntry.remaining_percentage, context.theme)}${ANSI_BOLD}`;
      const formattedValue = `${valueColor}${value}${ANSI_RESET}`;
      const formattedText = label
        ? `${labelColor}${label}${ANSI_RESET} ${formattedValue}`
        : formattedValue;
      return {
        id: 'quota',
        rawText,
        formattedText,
        label,
        value,
        color: singleEntry.disabled
          ? context.theme.palette.label
          : getPercentageColorHex(singleEntry.remaining_percentage, context.theme.palette),
        isEmpty: false,
      };
    }

    const quotaInfo = resolveModelQuota(model, context.quotaCache, orchestrator);
    const pct = typeof context.quota?.availablePercentage === 'number'
      ? context.quota.availablePercentage
      : quotaInfo.remaining_percentage;
    const meterOptions = {
      style: style.meter,
      width: style.meterWidth,
      showPercentage: style.showPercentage,
    };
    const value = formatMeter(pct, meterOptions);
    const color = getPercentageColor(pct, context.theme);
    const colorHex = getPercentageColorHex(pct, context.theme.palette);
    const formattedValue = formatStyledMeter(pct, meterOptions, `${color}${ANSI_BOLD}`, labelColor, ANSI_RESET);

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${formattedValue}`
      : formattedValue;

    return {
      id: 'quota',
      rawText,
      formattedText,
      label,
      value,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const quotaResetCountdownWidget: WidgetDefinition = {
  id: 'quota-reset-countdown',
  displayName: 'Quota Reset Countdown',
  description: 'Countdown time until the hourly quota bucket refreshes',
  category: 'quota',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const model = resolveFallbackModel(context);
    const orchestrator = context.meta?.orchestrator ?? context.orchestrator;
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const infoColor = hexToAnsiFg(context.theme.palette.tier1);

    let label = '';
    if (style.labels === 'compact') {
      label = 'reset';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota-reset-countdown', 'Hourly Reset:');
    }

    const entries = context.quota?.entries;
    if (entries && entries.length > 1) {
      const active = entries
        .map(e => ({
          label: e.label,
          countdown: e.reset_time ? formatResetTime(e.reset_time) : (e.refreshes_in || '')
        }))
        .filter(e => e.countdown.length > 0);
      const na = context.t('common.na', 'N/A');
      const value = active.length > 0
        ? active.map(e => `${e.label} ${e.countdown}`).join(' · ')
        : na;
      const rawText = label ? `${label} ${value}` : value;
      const formattedValue = active.length > 0
        ? active.map(e => `${labelColor}${e.label}${ANSI_RESET} ${infoColor}${ANSI_BOLD}${e.countdown}${ANSI_RESET}`).join(' · ')
        : `${infoColor}${ANSI_BOLD}${na}${ANSI_RESET}`;
      const formattedText = label
        ? `${labelColor}${label}${ANSI_RESET} ${formattedValue}`
        : formattedValue;
      return {
        id: 'quota-reset-countdown',
        rawText,
        formattedText,
        label,
        value,
        color: context.theme.palette.tier1,
        isEmpty: false,
      };
    }

    const quotaInfo = resolveModelQuota(model, context.quotaCache, orchestrator);
    const countdown = context.quota?.resetCountdownHuman
      || resolveResetLabel(
        typeof context.quota?.availablePercentage === 'number'
          ? context.quota.availablePercentage
          : quotaInfo.remaining_percentage,
        quotaInfo.reset_time,
        quotaInfo.refreshes_in,
        context.t('common.na', 'N/A'),
        '5h'
      );

    const rawText = label ? `${label} ${countdown}` : countdown;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${infoColor}${ANSI_BOLD}${countdown}${ANSI_RESET}`
      : `${infoColor}${ANSI_BOLD}${countdown}${ANSI_RESET}`;

    return {
      id: 'quota-reset-countdown',
      rawText,
      formattedText,
      label,
      value: countdown,
      color: context.theme.palette.tier1,
      isEmpty: false,
    };
  },
};

export const quotaWeeklyWidget: WidgetDefinition = {
  id: 'quota-weekly',
  displayName: 'Weekly Quota',
  description: 'Weekly quota pool available percentage',
  category: 'quota',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const model = resolveFallbackModel(context);
    const orchestrator = context.meta?.orchestrator ?? context.orchestrator;
    const labelColor = hexToAnsiFg(context.theme.palette.label);

    let label = '';
    if (style.labels === 'compact') {
      label = 'weekly';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota-weekly', 'Weekly Available:');
    }

    const entries = context.quota?.weeklyEntries;
    if (entries && entries.length > 1) {
      const value = entries.map(e => `${e.label} ${formatQuotaEntryText(e)}`).join(' · ');
      const rawText = label ? `${label} ${value}` : value;
      const formattedEntries = entries.map(e => {
        const entryText = formatQuotaEntryText(e);
        const valueColor = e.disabled
          ? labelColor
          : `${getPercentageColor(e.remaining_percentage, context.theme)}${ANSI_BOLD}`;
        return `${labelColor}${e.label}${ANSI_RESET} ${valueColor}${entryText}${ANSI_RESET}`;
      }).join(' · ');
      const formattedText = label
        ? `${labelColor}${label}${ANSI_RESET} ${formattedEntries}`
        : formattedEntries;
      const active = entries.filter(e => !e.disabled);
      const pctForColor = active.length > 0
        ? Math.min(...active.map(e => e.remaining_percentage))
        : 0;
      return {
        id: 'quota-weekly',
        rawText,
        formattedText,
        label,
        value,
        color: getPercentageColorHex(pctForColor, context.theme.palette),
        isEmpty: false,
      };
    }

    const singleEntry = entries && entries.length === 1 ? entries[0] : undefined;
    if (singleEntry && (singleEntry.disabled || singleEntry.remaining_amount !== undefined)) {
      const value = formatQuotaEntryText(singleEntry);
      const rawText = label ? `${label} ${value}` : value;
      const valueColor = singleEntry.disabled
        ? labelColor
        : `${getPercentageColor(singleEntry.remaining_percentage, context.theme)}${ANSI_BOLD}`;
      const formattedValue = `${valueColor}${value}${ANSI_RESET}`;
      const formattedText = label
        ? `${labelColor}${label}${ANSI_RESET} ${formattedValue}`
        : formattedValue;
      return {
        id: 'quota-weekly',
        rawText,
        formattedText,
        label,
        value,
        color: singleEntry.disabled
          ? context.theme.palette.label
          : getPercentageColorHex(singleEntry.remaining_percentage, context.theme.palette),
        isEmpty: false,
      };
    }

    const weeklyInfo = resolveWeeklyQuota(model, context.quotaCache, orchestrator);
    const pct = typeof context.quota?.weeklyPercentageGemini === 'number'
      ? context.quota.weeklyPercentageGemini
      : weeklyInfo.remaining_percentage;
    const meterOptions = {
      style: style.meter,
      width: style.meterWidth,
      showPercentage: style.showPercentage,
    };
    const value = formatMeter(pct, meterOptions);
    const color = getPercentageColor(pct, context.theme);
    const colorHex = getPercentageColorHex(pct, context.theme.palette);
    const formattedValue = formatStyledMeter(pct, meterOptions, `${color}${ANSI_BOLD}`, labelColor, ANSI_RESET);

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${formattedValue}`
      : formattedValue;

    return {
      id: 'quota-weekly',
      rawText,
      formattedText,
      label,
      value,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const quotaWeeklyCountdownWidget: WidgetDefinition = {
  id: 'quota-weekly-countdown',
  displayName: 'Weekly Quota Reset Countdown',
  description: 'Countdown time until weekly quota bucket refreshes',
  category: 'quota',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const model = resolveFallbackModel(context);
    const orchestrator = context.meta?.orchestrator ?? context.orchestrator;
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const infoColor = hexToAnsiFg(context.theme.palette.tier1);

    let label = '';
    if (style.labels === 'compact') {
      label = 'weekly-reset';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota-weekly-countdown', 'Weekly Reset:');
    }

    const entries = context.quota?.weeklyEntries;
    if (entries && entries.length > 1) {
      const active = entries
        .map(e => ({
          label: e.label,
          countdown: e.reset_time ? formatResetTime(e.reset_time) : (e.refreshes_in || '')
        }))
        .filter(e => e.countdown.length > 0);
      const na = context.t('common.na', 'N/A');
      const value = active.length > 0
        ? active.map(e => `${e.label} ${e.countdown}`).join(' · ')
        : na;
      const rawText = label ? `${label} ${value}` : value;
      const formattedValue = active.length > 0
        ? active.map(e => `${labelColor}${e.label}${ANSI_RESET} ${infoColor}${ANSI_BOLD}${e.countdown}${ANSI_RESET}`).join(' · ')
        : `${infoColor}${ANSI_BOLD}${na}${ANSI_RESET}`;
      const formattedText = label
        ? `${labelColor}${label}${ANSI_RESET} ${formattedValue}`
        : formattedValue;
      return {
        id: 'quota-weekly-countdown',
        rawText,
        formattedText,
        label,
        value,
        color: context.theme.palette.tier1,
        isEmpty: false,
      };
    }

    const weeklyInfo = resolveWeeklyQuota(model, context.quotaCache, orchestrator);
    const countdown = context.quota?.weeklyResetCountdownHuman
      || resolveResetLabel(
        typeof context.quota?.weeklyPercentageGemini === 'number'
          ? context.quota.weeklyPercentageGemini
          : weeklyInfo.remaining_percentage,
        weeklyInfo.reset_time,
        weeklyInfo.refreshes_in,
        context.t('common.na', 'N/A'),
        '7d'
      );

    const rawText = label ? `${label} ${countdown}` : countdown;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${infoColor}${ANSI_BOLD}${countdown}${ANSI_RESET}`
      : `${infoColor}${ANSI_BOLD}${countdown}${ANSI_RESET}`;

    return {
      id: 'quota-weekly-countdown',
      rawText,
      formattedText,
      label,
      value: countdown,
      color: context.theme.palette.tier1,
      isEmpty: false,
    };
  },
};
