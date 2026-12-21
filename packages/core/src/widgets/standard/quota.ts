import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import type { ModelQuotaSnapshot, QuotaCacheData, WeeklyQuotaSnapshot, AgenticSessionMeta } from '../../types/context.js';
import { resolveFallbackModel } from './model.js';
import { ANSI_BOLD, ANSI_RESET, getPercentageColor, getPercentageColorHex } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';
import { formatMeter, formatStyledMeter, resolveWidgetStyle } from '../../formatters/meters.js';
import { formatResetTime } from '../../formatters/time.js';

export function normalizeModelName(name: string): string {
  return (typeof name === 'string' ? name : '').toLowerCase().replace(/[^a-z0-9]+/g, '');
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
      let reset_time: string | undefined = val.reset_time || val.resetTime || val.resetTimestamp || val.reset_timestamp;
      if (!reset_time && typeof val.reset_in_seconds === 'number' && val.reset_in_seconds > 0) {
        reset_time = new Date(Date.now() + val.reset_in_seconds * 1000).toISOString();
      }

      const refreshes_in = reset_time ? formatResetTime(reset_time) : '';

      const snapshot: ModelQuotaSnapshot = {
        remaining_percentage,
        ...(reset_time ? { reset_time: String(reset_time) } : {}),
        ...(refreshes_in ? { refreshes_in } : {})
      };

      const normKey = key.toLowerCase().replace(/[^a-z0-9]+/g, '');
      if (normKey.includes('weekly') || normKey.includes('7d')) {
        const pool = (normKey.includes('3p') || normKey.includes('claude') || normKey.includes('gpt')) ? '3p' : 'gemini';
        weekly[pool] = snapshot;
        weekly[normKey] = snapshot;
      } else {
        models[normKey] = snapshot;
        if (normKey.includes('gemini') || normKey === '5h') {
          models['gemini'] = snapshot;
        }
        if (normKey.includes('3p') || normKey.includes('claude') || normKey.includes('gpt')) {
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
      if (currentModelNorm.includes('gemini') && models['gemini']) {
        models[currentModelNorm] = models['gemini'];
      } else if ((currentModelNorm.includes('claude') || currentModelNorm.includes('gpt') || currentModelNorm.includes('3p')) && models['3p']) {
        models[currentModelNorm] = models['3p'];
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

export function resolveModelQuota(fallbackModel: string, cache?: QuotaCacheData | null): ModelQuotaSnapshot {
  const normModel = normalizeModelName(fallbackModel);
  let modelQuota: ModelQuotaSnapshot | null = null;

  if (cache?.models) {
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

    if (!modelQuota) {
      const isGemini = normModel.includes('gemini');
      const is3p = normModel.includes('claude') || normModel.includes('gpt') || normModel.includes('o1') || normModel.includes('o3') || normModel.includes('sonnet') || normModel.includes('haiku') || normModel.includes('opus');

      if (isGemini) {
        for (const k of ['gemini', 'gemini5h', 'gemini-5h']) {
          if (cache.models[k]) {
            modelQuota = cache.models[k]!;
            break;
          }
        }
        if (!modelQuota) {
          for (const k in cache.models) {
            if (k.includes('gemini')) {
              const entry = cache.models[k]!;
              if (!modelQuota || entry.remaining_percentage < modelQuota.remaining_percentage) {
                modelQuota = entry;
              }
            }
          }
        }
      } else if (is3p) {
        for (const k of ['3p', '3p5h', '3p-5h', 'thirdparty']) {
          if (cache.models[k]) {
            modelQuota = cache.models[k]!;
            break;
          }
        }
        if (!modelQuota) {
          for (const k in cache.models) {
            if (k.includes('claude') || k.includes('gpt') || k.includes('3p')) {
              const entry = cache.models[k]!;
              if (!modelQuota || entry.remaining_percentage < modelQuota.remaining_percentage) {
                modelQuota = entry;
              }
            }
          }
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

export function resolveWeeklyQuota(fallbackModel: string, cache?: QuotaCacheData | null): WeeklyQuotaSnapshot {
  const normModel = normalizeModelName(fallbackModel);
  let pool = '';
  if (normModel.includes('gemini')) {
    pool = 'gemini';
  } else if (normModel.includes('claude') || normModel.includes('gpt') || normModel.includes('o1') || normModel.includes('o3') || normModel.includes('sonnet') || normModel.includes('haiku') || normModel.includes('opus')) {
    pool = '3p';
  }

  if (pool && cache?.weekly) {
    for (const key of [pool, `${pool}weekly`, `${pool}-weekly`]) {
      if (cache.weekly[key]) {
        return cache.weekly[key]!;
      }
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

export const quotaWidget: WidgetDefinition = {
  id: 'quota',
  displayName: 'Hourly Quota',
  description: '5-hour available quota percentage with 4-tier color grading',
  category: 'quota',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const model = resolveFallbackModel(context);
    const quotaInfo = resolveModelQuota(model, context.quotaCache);
    const pct = typeof context.quota?.availablePercentage === 'number'
      ? context.quota.availablePercentage
      : quotaInfo.remaining_percentage;
    const meterOptions = {
      style: style.meter,
      width: style.meterWidth,
      showPercentage: style.showPercentage,
    };
    const value = formatMeter(pct, meterOptions);

    let label = '';
    if (style.labels === 'compact') {
      label = 'hourly';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota', 'Hourly Available:');
    }

    const labelColor = hexToAnsiFg(context.theme.palette.label);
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
    const quotaInfo = resolveModelQuota(model, context.quotaCache);
    const dynamicCountdown = quotaInfo.reset_time ? formatResetTime(quotaInfo.reset_time) : '';
    const countdown = context.quota?.resetCountdownHuman || dynamicCountdown || quotaInfo.refreshes_in || context.t('common.na', 'N/A');

    let label = '';
    if (style.labels === 'compact') {
      label = 'reset';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota-reset-countdown', 'Hourly Reset:');
    }
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const infoColor = hexToAnsiFg(context.theme.palette.tier1);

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
    const weeklyInfo = resolveWeeklyQuota(model, context.quotaCache);
    const pct = typeof context.quota?.weeklyPercentageGemini === 'number'
      ? context.quota.weeklyPercentageGemini
      : weeklyInfo.remaining_percentage;
    const meterOptions = {
      style: style.meter,
      width: style.meterWidth,
      showPercentage: style.showPercentage,
    };
    const value = formatMeter(pct, meterOptions);

    let label = '';
    if (style.labels === 'compact') {
      label = 'weekly';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota-weekly', 'Weekly Available:');
    }

    const labelColor = hexToAnsiFg(context.theme.palette.label);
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
    const weeklyInfo = resolveWeeklyQuota(model, context.quotaCache);
    const dynamicCountdown = weeklyInfo.reset_time ? formatResetTime(weeklyInfo.reset_time) : '';
    const countdown = context.quota?.weeklyResetCountdownHuman || dynamicCountdown || weeklyInfo.refreshes_in || context.t('common.na', 'N/A');

    let label = '';
    if (style.labels === 'compact') {
      label = 'weekly-reset';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota-weekly-countdown', 'Weekly Reset:');
    }
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const infoColor = hexToAnsiFg(context.theme.palette.tier1);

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
