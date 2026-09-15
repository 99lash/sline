import type { StyleConfig } from '../types/config.js';
import type { WidgetContext } from '../types/widget.js';

export interface MeterOptions {
  style?: 'bar' | 'dots' | 'text';
  width?: number;
  filledChar?: string;
  emptyChar?: string;
  precision?: number;
}

/**
 * Formats a numeric percentage (0-100) into a progress bar, dot gauge, or text percentage.
 */
export function formatMeter(percentage: number, options?: MeterOptions): string {
  const style = options?.style ?? 'bar';
  const rawWidth = typeof options?.width === 'number' && Number.isFinite(options.width)
    ? Math.floor(options.width)
    : 10;
  const width = Math.max(1, rawWidth);
  const clamped = Math.max(0, Math.min(100, isNaN(percentage) ? 0 : percentage));

  if (style === 'text') {
    if (options?.precision !== undefined && Number.isFinite(options.precision)) {
      const precision = Math.max(0, Math.min(20, Math.floor(options.precision)));
      return `${clamped.toFixed(precision)}%`;
    }
    return `${Math.round(clamped)}%`;
  }

  const filledChar = options?.filledChar ?? (style === 'dots' ? '●' : '█');
  const emptyChar = options?.emptyChar ?? (style === 'dots' ? '○' : '░');
  const filledCount = Math.round((clamped / 100) * width);
  const emptyCount = width - filledCount;
  return filledChar.repeat(filledCount) + emptyChar.repeat(emptyCount);
}

/**
 * Resolves the effective StyleConfig for a widget from widget-level config,
 * context-level style, or fallback defaults ({ labels: 'compact', meter: 'text', meterWidth: 10 }).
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
  };
}
