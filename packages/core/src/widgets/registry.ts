import type {
  WidgetDefinition,
  WidgetId,
  WidgetCategory,
  WidgetContext,
  WidgetConfig,
  WidgetRenderResult,
  CommandWidgetConfig
} from '../types/widget.js';
import { STANDARD_WIDGETS } from './standard/index.js';
import { renderCommandWidget } from './command.js';

export class WidgetRegistry {
  private widgets: Map<string, WidgetDefinition> = new Map();

  constructor() {
    this.registerDefaults();
  }

  public register(widget: WidgetDefinition): void {
    this.widgets.set(widget.id, widget);
  }

  public unregister(id: string): boolean {
    return this.widgets.delete(id);
  }

  public get(id: string): WidgetDefinition | undefined {
    return this.widgets.get(id);
  }

  public has(id: string): boolean {
    return this.widgets.has(id);
  }

  public getAll(): WidgetDefinition[] {
    return Array.from(this.widgets.values());
  }

  public getByCategory(category: WidgetCategory): WidgetDefinition[] {
    return this.getAll().filter(w => w.category === category);
  }

  public renderWidget(
    id: WidgetId,
    context: WidgetContext,
    config?: WidgetConfig
  ): WidgetRenderResult | Promise<WidgetRenderResult> {
    const widget = this.get(id);
    if (!widget) {
      if (config && config.type === 'command') {
        return renderCommandWidget(config as CommandWidgetConfig, context);
      }
      return {
        id,
        rawText: '',
        formattedText: '',
        label: '',
        value: '',
        color: '',
        isEmpty: true,
      };
    }
    return widget.render(context, config);
  }

  private registerDefaults(): void {
    for (const widget of STANDARD_WIDGETS) {
      this.register(widget);
    }
  }
}

export const defaultWidgetRegistry = new WidgetRegistry();
