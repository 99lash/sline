import { Command } from 'commander';
import { createPresetCommand } from './commands/preset.js';
import { createWidgetCommand } from './commands/widget.js';
import { createThemeCommand } from './commands/theme.js';
import { createSeparatorCommand } from './commands/separator.js';
import { createLangCommand } from './commands/lang.js';
import { createDoctorCommand } from './commands/doctor.js';
import { createPreviewCommand } from './commands/preview.js';
import { createInitCommand } from './commands/init.js';

export * from './commands/preset.js';
export * from './commands/widget.js';
export * from './commands/theme.js';
export * from './commands/separator.js';
export * from './commands/lang.js';
export * from './commands/doctor.js';
export * from './commands/preview.js';
export * from './commands/init.js';

export function createCliProgram(): Command {
  const program = new Command('sline')
    .version('1.0.2', '-v, --version', 'Output current version')
    .description('Next-Gen CLI Statusline & Quota Manager for Agentic AI Terminals');

  program.addCommand(createPresetCommand());
  program.addCommand(createWidgetCommand());
  program.addCommand(createThemeCommand());
  program.addCommand(createSeparatorCommand());
  program.addCommand(createLangCommand());
  program.addCommand(createDoctorCommand());
  program.addCommand(createPreviewCommand());
  program.addCommand(createInitCommand());

  program
    .command('dashboard', { isDefault: false })
    .description('Launch the interactive full-screen TUI dashboard')
    .action(async () => {
      try {
        const { launchDashboard } = await import('../tui/index.js');
        await launchDashboard();
      } catch (err: any) {
        console.error(`Failed to launch TUI dashboard: ${err.message}`);
      }
    });

  // Default action when run with no arguments
  program.action(async () => {
    if (process.stdin.isTTY && process.stdout.isTTY) {
      try {
        const { launchDashboard } = await import('../tui/index.js');
        await launchDashboard();
      } catch {
        program.help();
      }
    } else {
      program.help();
    }
  });

  return program;
}

export async function runCli(argv: string[] = process.argv): Promise<void> {
  const program = createCliProgram();
  await program.parseAsync(argv);
}
