import { Command } from 'commander';
import { loadConfig, saveConfig, SEPARATORS, type SeparatorStyle } from '@sline/core';
import { syncAntigravitySettings } from '../../adapters/index.js';

export function createSeparatorCommand(): Command {
  const sep = new Command('separator')
    .alias('sep')
    .description('View or change statusline badge separator')
    .argument('[style]', 'Separator style (pipe, bullet, arrow, none, slant, round, ascii)')
    .action((style?: string) => {
      const config = loadConfig();

      if (!style) {
        console.log('\nAvailable Statusline Separators:');
        console.log('──────────────────────────────────────────────────');
        const styles = Object.keys(SEPARATORS) as SeparatorStyle[];
        for (const key of styles) {
          const s = SEPARATORS[key];
          const isActive = config.separator === key;
          const prefix = isActive ? ' * ' : '   ';
          const activeLabel = isActive ? ' (active)' : '';
          console.log(`${prefix}${key.padEnd(12)} Example: [ Badge A ]${s.left}[ Badge B ]${activeLabel}`);
        }
        console.log('──────────────────────────────────────────────────');
        console.log(`Use 'sline separator <style>' to switch separator.\n`);
        return;
      }

      if (!(SEPARATORS as Record<string, any>)[style]) {
        console.error(`Error: Unknown separator style "${style}".`);
        console.log(`Available styles: ${Object.keys(SEPARATORS).join(', ')}`);
        process.exitCode = 1;
        return;
      }

      config.separator = style as SeparatorStyle;
      saveConfig(config);
      syncAntigravitySettings({ config });
      console.log(`✓ Switched separator to "${style}".`);
    });

  return sep;
}
