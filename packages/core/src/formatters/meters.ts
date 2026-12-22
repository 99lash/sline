import type { StyleConfig } from '../types/config.js';
import type { WidgetContext } from '../types/widget.js';

export interface MeterOptions {
  style?: 'bar' | 'dots' | 'text';
  width?: number;
  filledChar?: string;
  emptyChar?: string;
  precision?: number;
  showPercentage?: boolean;
}

export interface MeterParts {
  filled: string;
  empty: string;
  percentageText: string;
  raw: string;
}

function formatPercentageText(clamped: number, precision?: number): string {
  if (precision !== undefined && Number.isFinite(precision)) {
    const clampedPrecision = Math.max(0, Math.min(20, Math.floor(precision)));
    return `${clamped.toFixed(clampedPrecision)}%`;
  }
  // + 1e-9 avoids IEEE-754 drift (e.g., 0.29 * 100 === 28.999999999999996 -> 29%) while truncating real decimals
  return `${Math.floor(clamped + 1e-9)}%`;
}

/**
 * Computes the individual filled, empty, percentage, and combined ANSI-free parts of a meter.
 */
export function getMeterParts(percentage: number, options?: MeterOptions): MeterParts {
  const style = options?.style ?? 'bar';
  const rawWidth = typeof options?.width === 'number' && Number.isFinite(options.width)
    ? Math.floor(options.width)
    : 10;
  const width = Math.max(1, rawWidth);
  const clamped = Math.max(0, Math.min(100, isNaN(percentage) ? 0 : percentage));
  const pctText = formatPercentageText(clamped, options?.precision);

  if (style === 'text') {
    return {
      filled: '',
      empty: '',
      percentageText: pctText,
      raw: pctText,
    };
  }

  const filledChar = options?.filledChar ?? (style === 'dots' ? '●' : '█');
  const emptyChar = options?.emptyChar ?? (style === 'dots' ? '○' : '░');
  const filledCount = Math.round((clamped / 100) * width);
  const emptyCount = width - filledCount;
  const filled = filledChar.repeat(filledCount);
  const empty = emptyChar.repeat(emptyCount);
  const gauge = filled + empty;
  const showPercentage = options?.showPercentage !== false;

  return {
    filled,
    empty,
    percentageText: showPercentage ? pctText : '',
    raw: showPercentage ? `${gauge} ${pctText}` : gauge,
  };
}

/**
 * Formats a numeric percentage (0-100) into a progress bar, dot gauge, or text percentage.
 * Always returns an ANSI-free string.
 */
export function formatMeter(percentage: number, options?: MeterOptions): string {
  return getMeterParts(percentage, options).raw;
}

/**
 * Formats a meter with ANSI contrast: filled gauge cells and percentage use activePrefix,
 * while empty track cells use mutedPrefix. Guarantees stripAnsi(result) === formatMeter(percentage, options).
 */
export function formatStyledMeter(
  percentage: number,
  options: MeterOptions | undefined,
  activePrefix: string,
  mutedPrefix: string,
  reset: string
): string {
  const parts = getMeterParts(percentage, options);

  let gaugeFormatted = '';
  if (parts.filled) {
    gaugeFormatted += `${activePrefix}${parts.filled}${reset}`;
  }
  if (parts.empty) {
    gaugeFormatted += `${mutedPrefix}${parts.empty}${reset}`;
  }

  if (!gaugeFormatted) {
    return `${activePrefix}${parts.percentageText}${reset}`;
  }

  return parts.percentageText
    ? `${gaugeFormatted} ${activePrefix}${parts.percentageText}${reset}`
    : gaugeFormatted;
}

/**
 * Resolves the effective StyleConfig for a widget from widget-level config,
 * context-level style, or fallback defaults ({ labels: 'compact', meter: 'text', meterWidth: 10, showPercentage: true }).
 */
export function resolveWidgetStyle(context: WidgetContext): Required<StyleConfig> {
  const widgetStyle = context.widgetConfig?.style;
  const ctxStyle = context.style;

  const widgetCompact = context.widgetConfig && typeof (context.widgetConfig as { compact?: unknown }).compact === 'boolean'
    ? ((context.widgetConfig as { compact: boolean }).compact ? 'compact' : 'verbose')
    : undefined;

  return {
    labels: widgetStyle?.labels ?? widgetCompact ?? ctxStyle?.labels ?? 'compact',
    meter: widgetStyle?.meter ?? ctxStyle?.meter ?? 'text',
    meterWidth: widgetStyle?.meterWidth ?? ctxStyle?.meterWidth ?? 10,
    showPercentage: widgetStyle?.showPercentage ?? ctxStyle?.showPercentage ?? true,
  };
}
