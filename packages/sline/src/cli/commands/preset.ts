import fs from 'node:fs';
import path from 'node:path';
import { Command } from 'commander';
import { loadConfig, saveConfig, applyPreset } from '@sline/core';
import { syncAntigravitySettings, registerTrustedHook } from '../../adapters/index.js';

export function createPresetCommand(): Command {
  const preset = new Command('preset').description('Manage statusline presets');

  preset
    .command('list')
    .description('List all available presets')
    .option('--json', 'Output preset list as JSON')
    .action((opts) => {
      const config = loadConfig();
      const presets = config.presets || {};
      const active = config.activePreset || 'default';

      if (opts.json) {
        console.log(JSON.stringify({ activePreset: active, presets }, null, 2));
        return;
      }

      console.log('\nAvailable Statusline Presets:');
      console.log('──────────────────────────────────────────────────');
      const allNames = Array.from(new Set(['default', ...Object.keys(presets)]));
      for (const name of allNames) {
        const isActive = name === active;
        const p = presets[name];
        const theme = p?.theme || (name === 'default' ? config.theme : 'default');
        const sep = p?.separator || (name === 'default' ? config.separator : 'slant');
        const prefix = isActive ? ' * ' : '   ';
        const activeLabel = isActive ? ' (active)' : '';
        console.log(`${prefix}${name.padEnd(16)} [Theme: ${theme}, Separator: ${sep}]${activeLabel}`);
      }
      console.log('──────────────────────────────────────────────────');
      console.log(`Use 'sline preset use <name>' to activate a preset.\n`);
    });

  preset
    .command('use <name>')
    .description('Activate a named preset')
    .action((name: string) => {
      const config = loadConfig();
      if (!config.presets[name] && name !== 'default') {
        console.error(`Error: Preset "${name}" does not exist in configuration.`);
        process.exitCode = 1;
        return;
      }

      const updated = applyPreset(config, name);
      saveConfig(updated);
      syncAntigravitySettings({ config: updated });
      registerTrustedHook();

      console.log(`✓ Activated preset "${name}". Settings synchronized.`);
    });

  preset
    .command('create <name>')
    .description('Create a new preset from current configuration')
    .option('-f, --force', 'Overwrite existing preset if it exists')
    .action((name: string, opts) => {
      const config = loadConfig();
      if (config.presets[name] && !opts.force) {
        console.error(`Error: Preset "${name}" already exists. Use --force to overwrite.`);
        process.exitCode = 1;
        return;
      }

      config.presets[name] = {
        theme: config.theme,
        separator: config.separator,
        language: config.language,
        wrapping: config.wrapping,
        widgets: config.widgets.filter(w => w.enabled).map(w => w.id)
      };

      saveConfig(config);
      console.log(`✓ Created preset "${name}" with active settings.`);
    });

  preset
    .command('export <name>')
    .description('Export a preset configuration to JSON')
    .option('-o, --output <path>', 'Output file path')
    .action((name: string, opts) => {
      const config = loadConfig();
      const p = config.presets[name];
      if (!p) {
        console.error(`Error: Preset "${name}" not found.`);
        process.exitCode = 1;
        return;
      }

      const jsonStr = JSON.stringify(p, null, 2);
      if (opts.output) {
        const outPath = path.resolve(opts.output);
        const dir = path.dirname(outPath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(outPath, jsonStr + '\n', 'utf8');
        console.log(`✓ Exported preset "${name}" to ${outPath}`);
      } else {
        console.log(jsonStr);
      }
    });

  preset
    .command('import <filePath>')
    .description('Import a preset from a JSON file')
    .option('-n, --name <name>', 'Custom name for the imported preset')
    .option('-f, --force', 'Overwrite existing preset if it exists')
    .action((filePath: string, opts) => {
      const resolved = path.resolve(filePath);
      if (!fs.existsSync(resolved)) {
        console.error(`Error: File "${resolved}" does not exist.`);
        process.exitCode = 1;
        return;
      }

      try {
        const raw = fs.readFileSync(resolved, 'utf8');
        const parsed = JSON.parse(raw);
        const name = opts.name || path.basename(filePath, path.extname(filePath));

        const config = loadConfig();
        if (config.presets[name] && !opts.force) {
          console.error(`Error: Preset "${name}" already exists. Use --force to overwrite.`);
          process.exitCode = 1;
          return;
        }

        config.presets[name] = parsed;
        saveConfig(config);
        console.log(`✓ Imported preset "${name}" successfully.`);
      } catch (err: any) {
        console.error(`Error importing preset: ${err.message}`);
        process.exitCode = 1;
      }
    });

  return preset;
}
