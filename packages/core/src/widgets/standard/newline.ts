import type { WidgetDefinition, WidgetRenderResult } from '../../types/widget.js';

export const newlineWidget: WidgetDefinition = {
  id: 'n',
  displayName: 'Newline Break',
  description: 'Hard line break segment pushing subsequent widgets onto a new statusline row',
  category: 'layout',
  defaultEnabled: false,
  render: (): WidgetRenderResult => {
    return {
      id: 'n',
      rawText: '\n',
      formattedText: '\n',
      label: '',
      value: '\n',
      color: '',
      isEmpty: false,
      isNewline: true,
    };
  },
};

export const newlineAliasWidget: WidgetDefinition = {
  ...newlineWidget,
  id: 'newline',
};
