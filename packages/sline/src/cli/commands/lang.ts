import { Command } from 'commander';
import { loadConfig, saveConfig, normalizeLocaleCode, getAvailableLocales, type SupportedLocale } from '@sline/core';
import { syncAntigravitySettings } from '../../adapters/index.js';

export function createLangCommand(): Command {
  const lang = new Command('lang')
    .description('View or change active language')
    .argument('<code>', 'Language code (en, zh-tw, ja, tl, es, us, jp)')
    .action((code?: string) => {
      const config = loadConfig();
      const available = getAvailableLocales();

      if (!code) {
        console.log(`Current language: ${config.language}`);
        console.log(`Supported locales: ${available.join(', ')}`);
        return;
      }

      const normalized = normalizeLocaleCode(code);
      if (!available.includes(normalized)) {
        console.error(`Error: Unsupported language code "${code}". Supported: ${available.join(', ')}`);
        process.exitCode = 1;
        return;
      }

      config.language = normalized as SupportedLocale;
      saveConfig(config);
      syncAntigravitySettings({ config });
      console.log(`✓ Switched language to "${normalized}".`);
    });

  return lang;
}
