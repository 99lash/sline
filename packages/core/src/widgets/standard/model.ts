import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import type { OrchestratorConfig } from '../../types/context.js';
import { ANSI_BOLD, ANSI_RESET, getModelVendorColor, getModelVendorColorHex } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';
import { resolveWidgetStyle } from '../../formatters/meters.js';

export function isOrchestratorModel(modelName: string): boolean {
  return (typeof modelName === 'string' ? modelName : '').toLowerCase().includes('orchestrator');
}

function parseModelLabel(label: string): { short: string; effort?: string } {
  let short = label.trim().replace(/^(gemini|claude)\s+/i, '');
  let effort: string | undefined;
  const match = short.match(/\s*\((Low|Medium|High|XHigh|Extra|Max)\)\s*$/i);
  if (match) {
    effort = match[1];
    short = short.slice(0, match.index).trim();
  }
  return { short, effort };
}

/**
 * Formats an intuitive Orchestrator label (planner → executor) using settings.json config.
 */
export function formatOrchestratorLabel(baseModel: string, orchestrator?: OrchestratorConfig): string {
  if (!isOrchestratorModel(baseModel)) return baseModel;
  const plannerRaw = orchestrator?.planner?.trim();
  const executorRaw = orchestrator?.executor?.trim();
  if (!plannerRaw && !executorRaw) return baseModel;

  let plannerShort: string;
  let plannerEffort: string | undefined;
  if (plannerRaw) {
    const parsed = parseModelLabel(plannerRaw);
    plannerShort = parsed.short;
    plannerEffort = parsed.effort;
  } else {
    const parenMatch = baseModel.match(/\(([^)]+)\)/);
    plannerShort = parenMatch ? parenMatch[1]!.trim() : baseModel.trim();
  }

  if (!executorRaw) {
    return `Orchestrator (${plannerShort})`;
  }

  const executorParsed = parseModelLabel(executorRaw);
  if (
    plannerShort.toLowerCase() === executorParsed.short.toLowerCase() &&
    plannerEffort &&
    executorParsed.effort &&
    plannerEffort.toLowerCase() !== executorParsed.effort.toLowerCase()
  ) {
    return `Orchestrator (${plannerShort} (${plannerEffort}) × ${executorParsed.short} (${executorParsed.effort}))`;
  }
  return `Orchestrator (${plannerShort} × ${executorParsed.short})`;
}

export function resolveFallbackModel(context: WidgetContext): string {
  const models: unknown[] = [context.meta?.model, context.model];
  for (const m of models) {
    if (typeof m === 'string' && m.trim().length > 0) {
      return m;
    }
    if (m && typeof m === 'object') {
      const rec = m as Record<string, unknown>;
      for (const key of ['display_name', 'displayName', 'name', 'id']) {
        const val = rec[key];
        if (typeof val === 'string' && val.trim().length > 0) {
          return val;
        }
      }
    }
  }
  return 'Gemini 3.5 Flash (High)';
}

export const modelNameWidget: WidgetDefinition = {
  id: 'model-name',
  displayName: 'Model Name',
  description: 'Displays the active AI model name with vendor-specific branding color',
  category: 'model',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const baseModel = resolveFallbackModel(context);
    const orchestrator = isOrchestratorModel(baseModel)
      ? (context.meta?.orchestrator ?? context.orchestrator)
      : undefined;

    let model = baseModel;
    if (orchestrator) {
      model = formatOrchestratorLabel(baseModel, orchestrator);
    } else {
      const effort = context.meta?.model?.effort ?? context.model?.effort;
      if (typeof effort === 'string' && effort.trim().length > 0 && !/\((low|medium|high|xhigh|extra|max)\)\s*$/i.test(baseModel)) {
        const normalized = effort.trim();
        model = `${baseModel} (${normalized.charAt(0).toUpperCase()}${normalized.slice(1)})`;
      }
    }

    const colorSource = orchestrator?.planner || model;
    const modelColor = getModelVendorColor(colorSource, context.theme);
    const modelColorHex = getModelVendorColorHex(colorSource, context.theme);
    const labelColor = hexToAnsiFg(context.theme.palette.label);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'model-name',
        rawText: model,
        formattedText: `${modelColor}${ANSI_BOLD}${model}${ANSI_RESET}`,
        label: '',
        value: model,
        color: modelColorHex,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.model-name', 'Model:');
    const rawText = `${label} ${model}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${modelColor}${ANSI_BOLD}${model}${ANSI_RESET}`;

    return {
      id: 'model-name',
      rawText,
      formattedText,
      label,
      value: model,
      color: modelColorHex,
      isEmpty: false,
    };
  },
};
