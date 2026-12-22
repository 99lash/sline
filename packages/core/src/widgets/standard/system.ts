import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import { ANSI_BOLD, ANSI_RESET, getCountColor, getCountColorHex, getSandboxColor } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';
import { resolveWidgetStyle } from '../../formatters/meters.js';

export function safeGetCount(val: unknown): number {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number' && !isNaN(val)) return val;
  if (Array.isArray(val)) return val.length;
  if (typeof val === 'string') {
    const parsed = parseInt(val, 10);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export const memoryUsageWidget: WidgetDefinition = {
  id: 'memory-usage',
  displayName: 'RAM Usage',
  description: 'RSS memory consumption of the parent CLI process in MB',
  category: 'system',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    let rssMB = context.systemMetrics?.rssMemoryMB ?? context.systemMetrics?.processRssMb ?? context.system?.processRssMb;
    if (rssMB === undefined) {
      const bytes = context.systemMetrics?.processRssBytes ?? context.system?.processRssBytes;
      if (typeof bytes === 'number') {
        rssMB = Math.round(bytes / 1024 / 1024);
      } else {
        rssMB = Math.round(process.memoryUsage().rss / 1024 / 1024);
      }
    }
    const label = context.t('widgets.memory-usage', 'RAM:');
    const value = `${rssMB}MB`;
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const infoColor = hexToAnsiFg(context.theme.palette.tier1);

    const rawText = `${label} ${value}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${infoColor}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'memory-usage',
      rawText,
      formattedText,
      label,
      value,
      color: context.theme.palette.tier1,
      isEmpty: false,
    };
  },
};

export const sandboxStatusWidget: WidgetDefinition = {
  id: 'sandbox-status',
  displayName: 'Sandbox Status',
  description: 'Sandbox execution and network isolation status',
  category: 'system',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    let enabled = false;
    let allowNet = false;
    if (context.meta?.sandbox) {
      enabled = !!context.meta.sandbox.enabled;
      allowNet = !!context.meta.sandbox.allow_network;
    } else if (typeof context.agent?.sandbox === 'string') {
      const s = context.agent.sandbox.toLowerCase();
      enabled = s !== 'off';
      allowNet = s.includes('net') && !s.includes('no-net');
    }

    let statusLabel: string;
    let colorHex: string;

    if (!enabled) {
      statusLabel = context.t('sandbox.off', 'off');
      colorHex = context.theme.palette.tier4;
    } else if (allowNet) {
      statusLabel = context.t('sandbox.onNet', 'on (net)');
      colorHex = context.theme.palette.tier3;
    } else {
      statusLabel = context.t('sandbox.onNoNet', 'on (no-net)');
      colorHex = context.theme.palette.tier2;
    }

    const label = context.t('widgets.sandbox-status', 'Sandbox:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getSandboxColor(enabled, allowNet, context.theme);

    const rawText = `${label} ${statusLabel}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${statusLabel}${ANSI_RESET}`;

    return {
      id: 'sandbox-status',
      rawText,
      formattedText,
      label,
      value: statusLabel,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const backgroundTasksWidget: WidgetDefinition = {
  id: 'background-tasks',
  displayName: 'Background Tasks',
  description: 'Count of active background tasks and jobs',
  category: 'system',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const count = safeGetCount(
      context.meta?.task_count ??
      context.meta?.background_tasks ??
      context.meta?.background_tasks_count ??
      context.meta?.background_jobs ??
      context.agent?.backgroundTasksCount ??
      context.systemMetrics?.backgroundTasksCount ??
      0
    );
    const value = count.toString();
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getCountColor(count, context.theme);
    const colorHex = getCountColorHex(count, context.theme.palette);

    let label = '';
    if (style.labels === 'compact') {
      label = 'tasks';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.background-tasks', 'BG:');
    }

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${value}${ANSI_RESET}`
      : `${color}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'background-tasks',
      rawText,
      formattedText,
      label,
      value,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const cliVersionWidget: WidgetDefinition = {
  id: 'cli-version',
  displayName: 'CLI Version',
  description: 'Antigravity CLI version indicator',
  category: 'system',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const rawVer = context.meta?.version || context.systemMetrics?.cliVersion || context.system?.cliVersion;
    const ver = rawVer ? `v${rawVer}` : context.t('common.unknown', 'Unknown');
    const label = context.t('widgets.cli-version', 'CLI:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    const rawText = `${label} ${ver}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${ver}${ANSI_RESET}`;

    return {
      id: 'cli-version',
      rawText,
      formattedText,
      label,
      value: ver,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};
