import { Command } from 'commander';
import { loadConfig, applyPreset } from '@sline/core';
import { renderStatuslineSync } from '../../hook/render.js';

export function createPreviewCommand(): Command {
  return new Command('preview')
    .description('Render an instant terminal preview of the statusline')
    .option('-p, --preset <name>', 'Preset to preview')
    .option('-t, --theme <name>', 'Theme to preview')
    .option('-s, --separator <sep>', 'Separator style to preview')
    .option('-l, --lang <code>', 'Language to preview')
    .action((opts) => {
      let config = loadConfig();

      if (opts.preset) {
        try {
          config = applyPreset(config, opts.preset);
        } catch {
          // Ignore invalid preset name for preview
        }
      }
      if (opts.theme) config.theme = opts.theme;
      if (opts.separator) config.separator = opts.separator;
      if (opts.lang) config.language = opts.lang;

      const mockPayload = {
        model: { display_name: 'Gemini 3.5 Flash (High)' },
        context_usage: { percentage: 42 },
        agent_state: 'working',
        subagent_count: 2,
        background_task_count: 1
      };

      const rendered = renderStatuslineSync(config, mockPayload as any);
      console.log('\n❯ LIVE STATUSLINE PREVIEW:');
      console.log(rendered);
      console.log();
    });
}
