import { Command } from 'commander';
import { loadConfig, saveConfig, applyPreset } from '@sline/core';
import { syncAntigravitySettings, registerTrustedHook, deployHookFiles } from '../../adapters/index.js';

export function runHeadlessInit(options: {
  preset?: string;
  theme?: string;
  lang?: string;
  homeDir?: string;
} = {}): { initialized: boolean; preset: string; theme: string; lang: string; hookDeployed: boolean } {
  let config = loadConfig();

  if (options.preset && config.presets[options.preset]) {
    config = applyPreset(config, options.preset);
  }
  if (options.theme) config.theme = options.theme;
  if (options.lang) config.language = options.lang as any;

  saveConfig(config);

  const { renderHookPath } = deployHookFiles({ homeDir: options.homeDir });
  syncAntigravitySettings({ config, homeDir: options.homeDir, hookPath: renderHookPath });
  registerTrustedHook({ homeDir: options.homeDir, hookPath: renderHookPath });

  return {
    initialized: true,
    preset: config.activePreset || 'default',
    theme: config.theme,
    lang: config.language,
    hookDeployed: true
  };
}

export function createInitCommand(): Command {
  return new Command('init')
    .description('Initialize and configure sline for Antigravity CLI')
    .option('-y, --yes', 'Run headless non-interactive setup with default/passed options')
    .option('-p, --preset <name>', 'Starter preset to apply')
    .option('-t, --theme <name>', 'Theme to apply')
    .option('-l, --lang <code>', 'Language code to apply')
    .action(async (opts) => {
      if (opts.yes || !process.stdin.isTTY) {
        const res = runHeadlessInit(opts);
        console.log('\n✨ sline Initialized Successfully!');
        console.log('──────────────────────────────────────────────────');
        console.log(` Active Preset: ${res.preset}`);
        console.log(` Active Theme:  ${res.theme}`);
        console.log(` Active Locale: ${res.lang}`);
        console.log(` Fast Hook:     Deployed & Trusted`);
        console.log('──────────────────────────────────────────────────\n');
        return;
      }

      // If interactive TTY and not --yes, dynamically import and launch onboarding wizard
      try {
        const { launchOnboardingWizard } = await import('../../tui/index.js');
        await launchOnboardingWizard();
      } catch (_err: any) {
        // Fallback to headless if TUI unavailable
        runHeadlessInit(opts);
        console.log('✓ Initialized with defaults.');
      }
    });
}
