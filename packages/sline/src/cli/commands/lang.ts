import { Command } from 'commander';
import { loadConfig, saveConfig, normalizeLocaleCode, getAvailableLocales, type SupportedLocale } from '@sline/core';
import { syncAntigravitySettings } from '../../adapters/index.js';

export function createLangCommand(): Command {
  const lang = new Command('lang')
    .description('View or change active language')
    .argument('[code]', 'Language code (en, zh-tw, ja, tl, es, us, jp)')
    .action((code?: string) => {
      const config = loadConfig();
      const available = getAvailableLocales();

      if (!code) {
        console.log('\nAvailable Statusline Languages:');
        console.log('──────────────────────────────────────────────────');
        const labels: Record<string, string> = {
          'en': 'English (en / us)',
          'zh-tw': '繁體中文 (zh-tw)',
          'ja': '日本語 (ja / jp)',
          'tl': 'Tagalog / Filipino (tl / fil)',
          'es': 'Español (es)'
        };
        for (const loc of available) {
          const isActive = config.language === loc;
          const prefix = isActive ? ' * ' : '   ';
          const activeLabel = isActive ? ' (active)' : '';
          console.log(`${prefix}${loc.padEnd(10)} ${labels[loc] || loc}${activeLabel}`);
        }
        console.log('──────────────────────────────────────────────────');
        console.log(`Use 'sline lang <code>' to switch language.\n`);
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
