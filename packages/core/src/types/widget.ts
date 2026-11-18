import type { ThemeDefinition } from './theme.js';
import type { LanguageCode, WidgetId, StandardWidgetId, WidgetConfig, CommandWidgetConfig, StyleConfig } from './config.js';
import type { AgenticSessionMeta, QuotaCacheData, SystemMetrics, RenderContext } from './context.js';

export type { WidgetId, StandardWidgetId, WidgetConfig, CommandWidgetConfig, StyleConfig };

export type WidgetCategory =
  | 'model'
  | 'quota'
  | 'context'
  | 'vcs'
  | 'system'
  | 'agent'
  | 'account'
  | 'project'
  | 'layout'
  | 'custom';

export interface WidgetContext extends RenderContext {
  meta?: AgenticSessionMeta;
  quotaCache?: QuotaCacheData | null;
  systemMetrics?: SystemMetrics;
  theme: ThemeDefinition;
  language: LanguageCode;
  widgetConfig?: WidgetConfig;
  style?: StyleConfig;
  t: (key: string, fallback?: string, params?: Record<string, string | number>) => string;
}

export interface WidgetRenderResult {
  id: string;
  rawText: string;
  formattedText: string;
  label: string;
  value: string;
  color: string;
  isEmpty: boolean;
  isNewline?: boolean;
}

export interface RenderedBadge {
  text: string;
  ansiFormatted: string;
  plainWidth: number;
  fgHex?: string;
  bgHex?: string;
  isNewline?: boolean;
}

export interface WidgetDefinition {
  id: WidgetId;
  displayName: string;
  description: string;
  category: WidgetCategory;
  defaultEnabled: boolean;
  render: (context: WidgetContext, config?: WidgetConfig) => WidgetRenderResult | Promise<WidgetRenderResult>;
}

export interface WidgetRenderer {
  id: string;
  render(ctx: WidgetContext): RenderedBadge | WidgetRenderResult | null | Promise<RenderedBadge | WidgetRenderResult | null>;
}
