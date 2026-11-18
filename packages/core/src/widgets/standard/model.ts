import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import { ANSI_BOLD, ANSI_RESET, getModelVendorColor, getModelVendorColorHex } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';
import { resolveWidgetStyle } from '../../formatters/meters.js';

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
    const model = resolveFallbackModel(context);
    const modelColor = getModelVendorColor(model, context.theme);
    const modelColorHex = getModelVendorColorHex(model, context.theme);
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
