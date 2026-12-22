import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import { ANSI_BOLD, ANSI_RESET, getPercentageColor, getPercentageColorHex } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';
import { formatMeter, formatStyledMeter, resolveWidgetStyle } from '../../formatters/meters.js';

export function formatTokens(num?: number): string {
  if (!num || isNaN(num)) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
  return num.toString();
}

export function extractContextInfo(context: WidgetContext) {
  const cw = context.meta?.context_window;
  const metrics = context.metrics;
  const totalInput = cw?.total_input_tokens ?? metrics?.inputTokens ?? 0;
  const contextSize = cw?.context_window_size ?? metrics?.contextWindowSize ?? 1048576;
  let usedPct = cw?.used_percentage ?? metrics?.contextUsedPercentage ?? 0;
  if (!usedPct && typeof cw?.remaining_percentage === 'number' && Number.isFinite(cw.remaining_percentage)) {
    usedPct = Math.max(0, Math.min(100, 100 - cw.remaining_percentage));
  }
  if (!usedPct && contextSize > 0 && totalInput > 0) {
    usedPct = (totalInput / contextSize) * 100;
  }
  const remainingPct = Math.max(0, 100 - usedPct);
  return { totalInput, contextSize, usedPct, remainingPct };
}

export const contextUsedWidget: WidgetDefinition = {
  id: 'context-used',
  displayName: 'Context Used',
  description: 'Session context window consumption percentage',
  category: 'context',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const { usedPct, remainingPct } = extractContextInfo(context);
    const meterOptions = {
      style: style.meter,
      width: style.meterWidth,
      precision: 1,
      showPercentage: style.showPercentage,
    };
    const value = formatMeter(usedPct, meterOptions);

    let label = '';
    if (style.labels === 'compact') {
      label = 'ctx';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.context-used', 'Context Used:');
    }

    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getPercentageColor(remainingPct, context.theme);
    const colorHex = getPercentageColorHex(remainingPct, context.theme.palette);
    const formattedValue = formatStyledMeter(usedPct, meterOptions, `${color}${ANSI_BOLD}`, labelColor, ANSI_RESET);

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${formattedValue}`
      : formattedValue;

    return {
      id: 'context-used',
      rawText,
      formattedText,
      label,
      value,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const tokenCountWidget: WidgetDefinition = {
  id: 'token-count',
  displayName: 'Token Count',
  description: 'Ratio of consumed input tokens to total context window size',
  category: 'context',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const { totalInput, contextSize, remainingPct } = extractContextInfo(context);

    let label = '';
    if (style.labels === 'compact') {
      label = 'tokens';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.token-count', 'Tokens:');
    }

    const inputFmt = formatTokens(totalInput);
    const sizeFmt = formatTokens(contextSize);
    const value = `${inputFmt} / ${sizeFmt}`;
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getPercentageColor(remainingPct, context.theme);
    const colorHex = getPercentageColorHex(remainingPct, context.theme.palette);

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${color}${inputFmt}${ANSI_RESET} / ${sizeFmt}`
      : `${color}${inputFmt}${ANSI_RESET} / ${sizeFmt}`;

    return {
      id: 'token-count',
      rawText,
      formattedText,
      label,
      value,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const sessionCostWidget: WidgetDefinition = {
  id: 'session-cost',
  displayName: 'Session Cost',
  description: 'Estimated session spend in USD from CLI cost metadata',
  category: 'context',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const totalUsd = context.meta?.cost?.total_usd;
    if (typeof totalUsd !== 'number' || !Number.isFinite(totalUsd) || totalUsd < 0) {
      return {
        id: 'session-cost',
        rawText: '',
        formattedText: '',
        label: '',
        value: '',
        color: context.theme.palette.primary,
        isEmpty: true,
      };
    }

    const style = resolveWidgetStyle(context);
    const formattedAmount = totalUsd === 0
      ? '$0.00'
      : totalUsd >= 0.01
        ? `$${totalUsd.toFixed(2)}`
        : `$${totalUsd.toFixed(4)}`;
    const value = context.meta?.cost?.estimated ? `~${formattedAmount}` : formattedAmount;

    let label = '';
    if (style.labels === 'compact') {
      label = 'cost';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.session-cost', 'Cost:');
    }

    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${value}${ANSI_RESET}`
      : `${primaryColor}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'session-cost',
      rawText,
      formattedText,
      label,
      value,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};

