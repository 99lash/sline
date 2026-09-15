import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import type { ModelQuotaSnapshot, QuotaCacheData, WeeklyQuotaSnapshot } from '../../types/context.js';
import { resolveFallbackModel } from './model.js';
import { ANSI_BOLD, ANSI_RESET, getPercentageColor, getPercentageColorHex } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';
import { formatMeter, resolveWidgetStyle } from '../../formatters/meters.js';

export function normalizeModelName(name: string): string {
  return (typeof name === 'string' ? name : '').toLowerCase().replace(/[^a-z0-9]+/g, '');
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
      const families = ['claude', 'gemini', 'gpt'];
      const modelFamily = families.find(f => normModel.includes(f));
      if (modelFamily) {
        for (const k in cache.models) {
          if (k.includes(modelFamily)) {
            const entry = cache.models[k]!;
            if (!modelQuota || entry.remaining_percentage < modelQuota.remaining_percentage) {
              modelQuota = entry;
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
  } else if (normModel.includes('claude') || normModel.includes('gpt')) {
    pool = '3p';
  }

  if (pool && cache?.weekly?.[pool]) {
    return cache.weekly[pool]!;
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
    const value = formatMeter(pct, { style: style.meter, width: style.meterWidth });

    let label = '';
    if (style.labels === 'compact') {
      label = 'hourly';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota', 'Hourly Available:');
    }

    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getPercentageColor(pct, context.theme);
    const colorHex = getPercentageColorHex(pct, context.theme.palette);

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${value}${ANSI_RESET}`
      : `${color}${ANSI_BOLD}${value}${ANSI_RESET}`;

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
    const countdown = context.quota?.resetCountdownHuman || quotaInfo.refreshes_in || context.t('common.na', 'N/A');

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
    const value = formatMeter(pct, { style: style.meter, width: style.meterWidth });

    let label = '';
    if (style.labels === 'compact') {
      label = 'weekly';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.quota-weekly', 'Weekly Available:');
    }

    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getPercentageColor(pct, context.theme);
    const colorHex = getPercentageColorHex(pct, context.theme.palette);

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${value}${ANSI_RESET}`
      : `${color}${ANSI_BOLD}${value}${ANSI_RESET}`;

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
    const countdown = context.quota?.weeklyResetCountdownHuman || weeklyInfo.refreshes_in || context.t('common.na', 'N/A');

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
