import { Command } from 'commander';
import { loadConfig, saveConfig, BUILTIN_THEMES } from '@sline/core';
import { syncAntigravitySettings } from '../../adapters/index.js';

export function createThemeCommand(): Command {
  const theme = new Command('theme')
    .description('View or change the active color theme')
    .argument('[name]', 'Theme name to apply')
    .action((name?: string) => {
      const config = loadConfig();

      if (!name) {
        console.log('\nAvailable Themes:');
        console.log('──────────────────────────────────────────────────');
        const themeKeys = Object.keys(BUILTIN_THEMES);
        for (const key of themeKeys) {
          const t = (BUILTIN_THEMES as Record<string, any>)[key];
          const isActive = config.theme === key;
          const prefix = isActive ? ' * ' : '   ';
          const activeLabel = isActive ? ' (active)' : '';
          console.log(`${prefix}${key.padEnd(20)} ${t?.displayName || key}${activeLabel}`);
        }
        console.log('──────────────────────────────────────────────────');
        console.log(`Use 'sline theme <name>' to activate a theme.\n`);
        return;
      }

      if (!(BUILTIN_THEMES as Record<string, any>)[name]) {
        console.warn(`Warning: Theme "${name}" is not a recognized built-in theme. Applying anyway.`);
      }

      config.theme = name;
      saveConfig(config);
      syncAntigravitySettings({ config });
      console.log(`✓ Switched theme to "${name}".`);
    });

  return theme;
}
