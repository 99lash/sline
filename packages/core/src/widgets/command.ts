import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import type { CommandWidgetConfig, WidgetContext, WidgetRenderResult } from '../types/widget.js';
import { ANSI_BOLD, ANSI_RESET } from '../themes/grading.js';
import { hexToAnsiFg } from '../formatters/ansi.js';

const execAsync = promisify(exec);

export interface CommandExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
}

export async function runCustomCommand(
  cmd: string,
  options: { timeoutMs?: number; cwd?: string; maxBuffer?: number } = {}
): Promise<CommandExecutionResult> {
  const startTime = Date.now();
  const timeout = options.timeoutMs ?? 1000;
  const cwd = options.cwd ?? process.cwd();
  const maxBuffer = options.maxBuffer ?? 1024 * 1024;

  try {
    const { stdout, stderr } = await execAsync(cmd, {
      timeout,
      cwd,
      maxBuffer,
      windowsHide: true,
      encoding: 'utf8',
    });
    return {
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      exitCode: 0,
      durationMs: Date.now() - startTime,
    };
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; code?: number };
    return {
      stdout: (error.stdout || '').trim(),
      stderr: (error.stderr || (err instanceof Error ? err.message : String(err))).trim(),
      exitCode: error.code ?? 1,
      durationMs: Date.now() - startTime,
    };
  }
}

export async function renderCommandWidget(
  config: CommandWidgetConfig,
  context: WidgetContext
): Promise<WidgetRenderResult> {
  if (!config.enabled || !config.command) {
    return {
      id: config.id,
      rawText: '',
      formattedText: '',
      label: config.label || '',
      value: '',
      color: '',
      isEmpty: true,
    };
  }

  const execRes = await runCustomCommand(config.command, {
    timeoutMs: config.timeoutMs || 1000,
    cwd: (typeof context.meta?.project?.path === 'string' && context.meta.project.path)
      ? context.meta.project.path
      : process.cwd(),
  });

  if (execRes.exitCode !== 0 || !execRes.stdout) {
    return {
      id: config.id,
      rawText: '',
      formattedText: '',
      label: config.label || '',
      value: '',
      color: '',
      isEmpty: true,
    };
  }

  const rawValue = execRes.stdout.split('\n')[0] || '';
  const prefix = config.prefix || '';
  const suffix = config.suffix || '';
  const displayValue = `${prefix}${rawValue}${suffix}`;

  const labelText = config.label ? `${config.label}: ` : '';
  const labelColor = hexToAnsiFg(context.theme.palette.label);
  const valColor = config.color ? hexToAnsiFg(config.color) : hexToAnsiFg(context.theme.palette.primary);

  const rawText = `${labelText}${displayValue}`;
  const formattedText = config.label
    ? `${labelColor}${labelText}${ANSI_RESET}${valColor}${ANSI_BOLD}${displayValue}${ANSI_RESET}`
    : `${valColor}${ANSI_BOLD}${displayValue}${ANSI_RESET}`;

  return {
    id: config.id,
    rawText,
    formattedText,
    label: config.label || '',
    value: displayValue,
    color: config.color || context.theme.palette.primary,
    isEmpty: false,
  };
}
