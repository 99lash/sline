# Workshop Path C: Building a Statusline Widget

- **Turnaround Time**: 20–30 minutes
- **Files Modified**: `packages/core/src/widgets/`

## Step-by-Step Instructions

1. Create `packages/core/src/widgets/standard/battery.ts`:
```ts
import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/index.js';

export const batteryWidget: WidgetDefinition = {
  id: 'battery',
  name: 'Battery Status',
  category: 'system',
  description: 'Displays current battery level and charging state',
  icon: '🔋',
  render: (_context: WidgetContext): WidgetRenderResult => {
    return {
      rawText: '85%',
      formattedText: '🔋 85%',
      color: '#5cdb6d',
      isEmpty: false
    };
  }
};
```

2. Register the widget in `packages/core/src/widgets/registry.ts`.
3. Add a unit test in `packages/core/tests/widgets.test.ts`.
4. Run tests: `pnpm test`.
