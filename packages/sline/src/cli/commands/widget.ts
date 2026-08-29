import { Command } from 'commander';
import { loadConfig, saveConfig, STANDARD_WIDGETS, normalizeWidgetConfig } from '@sline/core';
import { syncAntigravitySettings } from '../../adapters/index.js';

export function createWidgetCommand(): Command {
  const widget = new Command('widget').description('Manage statusline widgets');

  widget
    .command('list')
    .description('List all available and configured widgets')
    .option('--json', 'Output widget list as JSON')
    .action((opts) => {
      const config = loadConfig();
      const widgets = config.widgets || [];

      if (opts.json) {
        console.log(JSON.stringify(widgets, null, 2));
        return;
      }

      console.log('\nConfigured Statusline Widgets:');
      console.log('──────────────────────────────────────────────────');
      widgets.forEach((w, idx) => {
        const check = w.enabled ? '[✓]' : '[ ]';
        const meta = (STANDARD_WIDGETS as Record<string, any>)[w.id];
        const icon = meta?.icon || (w.type === 'command' ? '⚡' : '•');
        const name = meta?.name || w.id;
        const category = meta?.category || (w.type === 'command' ? 'custom' : 'widget');
        const detail = w.type === 'command' ? ` (${w.command})` : '';
        console.log(`${check} ${(idx + 1).toString().padStart(2, ' ')}. ${icon} ${w.id.padEnd(24)} ${name} [${category}]${detail}`);
      });
      console.log('──────────────────────────────────────────────────');
      console.log(`Use 'sline widget enable <ids...>' or 'sline widget disable <ids...>' to toggle.\n`);
    });

  widget
    .command('enable <ids...>')
    .description('Enable one or more widgets')
    .action((ids: string[]) => {
      const config = loadConfig();
      const existing = config.widgets || [];

      for (const id of ids) {
        const found = existing.find(w => w.id === id);
        if (found) {
          found.enabled = true;
        } else {
          // Add standard widget if valid
          const norm = normalizeWidgetConfig({ id, enabled: true });
          if (norm) existing.push(norm);
        }
      }

      config.widgets = existing;
      saveConfig(config);
      syncAntigravitySettings({ config });
      console.log(`✓ Enabled widgets: ${ids.join(', ')}`);
    });

  widget
    .command('disable <ids...>')
    .description('Disable one or more widgets')
    .action((ids: string[]) => {
      const config = loadConfig();
      const existing = config.widgets || [];

      for (const id of ids) {
        const found = existing.find(w => w.id === id);
        if (found) {
          found.enabled = false;
        }
      }

      config.widgets = existing;
      saveConfig(config);
      syncAntigravitySettings({ config });
      console.log(`✓ Disabled widgets: ${ids.join(', ')}`);
    });

  widget
    .command('reorder <ids...>')
    .description('Set new ordering of statusline widgets')
    .action((ids: string[]) => {
      if (!ids || ids.length === 0) {
        console.error('Error: Must specify at least one widget ID.');
        process.exitCode = 1;
        return;
      }

      const config = loadConfig();
      const existing = config.widgets || [];
      const widgetMap = new Map(existing.map(w => [w.id, w]));

      const reordered: any[] = [];

      for (const id of ids) {
        if (widgetMap.has(id)) {
          reordered.push(widgetMap.get(id)!);
          widgetMap.delete(id);
        } else {
          const norm = normalizeWidgetConfig({ id, enabled: true });
          if (norm) reordered.push(norm);
        }
      }

      // Append remaining widgets
      for (const remaining of widgetMap.values()) {
        reordered.push(remaining);
      }

      config.widgets = reordered;
      saveConfig(config);
      syncAntigravitySettings({ config });
      console.log(`✓ Reordered widgets successfully.`);
    });

  return widget;
}
