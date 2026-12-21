import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { getDevPaths, setupDevHook, runDevTui, runDevAgy } from '../../scripts/dev.mjs';

describe('worktree dev isolation helper (scripts/dev.mjs)', () => {
  let tempRoot: string;

  beforeEach(() => {
    tempRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sline-dev-dx-')));
  });

  afterEach(() => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  function createFakeDist(root: string, files: ('index.js' | 'sline-render.mjs')[] = ['index.js', 'sline-render.mjs']) {
    const distDir = path.join(root, 'packages', 'sline', 'dist');
    fs.mkdirSync(distDir, { recursive: true });
    for (const file of files) {
      fs.writeFileSync(path.join(distDir, file), 'export async function main() {}\n', 'utf8');
    }
  }

  it('resolves isolated .sline-dev and .gemini paths relative to rootDir', () => {
    const paths = getDevPaths(tempRoot);
    expect(paths.configPath).toBe(path.join(tempRoot, '.sline-dev', 'config.json'));
    expect(paths.homeDir).toBe(path.join(tempRoot, '.sline-dev', 'home'));
    expect(paths.workspaceDir).toBe(path.join(tempRoot, '.sline-dev', 'workspace'));
    expect(paths.hookPath).toBe(path.join(tempRoot, '.sline-dev', 'hook.mjs'));
    expect(paths.agySettingsPath).toBe(path.join(tempRoot, '.sline-dev', 'agy-settings.json'));
    expect(paths.geminiSettingsPath).toBe(path.join(tempRoot, '.gemini', 'settings.json'));
    expect(paths.cliEntryPath).toBe(path.join(tempRoot, 'packages', 'sline', 'dist', 'index.js'));
    expect(paths.renderDistPath).toBe(path.join(tempRoot, 'packages', 'sline', 'dist', 'sline-render.mjs'));
  });

  it('throws helpful error when dist artifacts are missing', () => {
    expect(() => setupDevHook(tempRoot)).toThrow(/pnpm build/);
    expect(() => runDevTui(tempRoot)).toThrow(/pnpm build/);
  });

  it('writes hook.mjs wrapper and .gemini/settings.json preserving existing keys', () => {
    createFakeDist(tempRoot, ['sline-render.mjs']);
    fs.mkdirSync(path.join(tempRoot, '.gemini'), { recursive: true });
    fs.writeFileSync(
      path.join(tempRoot, '.gemini', 'settings.json'),
      JSON.stringify({ theme: 'dark', mcpServers: { test: {} } }, null, 2),
      'utf8'
    );

    const paths = setupDevHook(tempRoot);

    const hookCode = fs.readFileSync(paths.hookPath, 'utf8');
    expect(hookCode).toContain("process.env.SLINE_CONFIG_PATH = path.join(dir, 'config.json')");
    expect(hookCode).toContain("import('../packages/sline/dist/sline-render.mjs')");
    expect(hookCode).toContain('await main()');

    const settings = JSON.parse(fs.readFileSync(paths.geminiSettingsPath, 'utf8'));
    expect(settings.theme).toBe('dark');
    expect(settings.mcpServers).toEqual({ test: {} });
    expect(settings.statusLine).toEqual({
      enabled: true,
      type: 'command',
      command: `node ${paths.hookPath}`
    });
  });

  it('quotes hook command path in .gemini/settings.json when path contains spaces', () => {
    const spacedRoot = path.join(tempRoot, 'dir with spaces');
    createFakeDist(spacedRoot, ['sline-render.mjs']);

    const paths = setupDevHook(spacedRoot);
    const settings = JSON.parse(fs.readFileSync(paths.geminiSettingsPath, 'utf8'));
    expect(settings.statusLine.command).toBe(`node "${paths.hookPath}"`);
  });

  it('throws on malformed existing .gemini/settings.json instead of overwriting', () => {
    createFakeDist(tempRoot, ['sline-render.mjs']);
    fs.mkdirSync(path.join(tempRoot, '.gemini'), { recursive: true });
    fs.writeFileSync(path.join(tempRoot, '.gemini', 'settings.json'), '{not-valid-json', 'utf8');

    expect(() => setupDevHook(tempRoot)).toThrow();
  });

  it('spawns TUI dashboard with SLINE_CONFIG_PATH, SLINE_HOME_DIR, and SLINE_WORKSPACE_DIR isolated inside .sline-dev', () => {
    createFakeDist(tempRoot, ['index.js']);

    let capturedCmd = '';
    let capturedArgs: string[] = [];
    let capturedOpts: Record<string, any> = {};

    const status = runDevTui(tempRoot, ((cmd: string, args: string[], opts: Record<string, any>) => {
      capturedCmd = cmd;
      capturedArgs = args;
      capturedOpts = opts;
      return { status: 0 };
    }) as any);

    expect(status).toBe(0);
    expect(capturedCmd).toBe(process.execPath);
    expect(capturedArgs).toEqual([path.join(tempRoot, 'packages', 'sline', 'dist', 'index.js'), 'dashboard']);
    expect(capturedOpts.cwd).toBe(tempRoot);
    expect(capturedOpts.env.SLINE_CONFIG_PATH).toBe(path.join(tempRoot, '.sline-dev', 'config.json'));
    expect(capturedOpts.env.SLINE_HOME_DIR).toBe(path.join(tempRoot, '.sline-dev', 'home'));
    expect(capturedOpts.env.SLINE_WORKSPACE_DIR).toBe(path.join(tempRoot, '.sline-dev', 'workspace'));
  });

  it('isolates Vitest workers from real user home config and hooks via global setup', () => {
    const realHome = os.homedir();
    const tmpRoot = path.resolve(os.tmpdir());
    expect(path.resolve(process.env.SLINE_CONFIG_PATH || '')).toContain(tmpRoot);
    expect(path.resolve(process.env.SLINE_HOME_DIR || '')).toContain(tmpRoot);
    expect(path.resolve(process.env.SLINE_WORKSPACE_DIR || '')).toContain(tmpRoot);
    expect(path.resolve(process.env.SLINE_CACHE_DIR || '')).toContain(tmpRoot);
    expect(path.resolve(process.env.SLINE_CONFIG_PATH || '')).not.toBe(
      path.join(realHome, '.config', 'sline', 'config.json')
    );
  });

  it('generated hook wrapper executes main() with SLINE_CONFIG_PATH set to .sline-dev/config.json', () => {
    const distDir = path.join(tempRoot, 'packages', 'sline', 'dist');
    fs.mkdirSync(distDir, { recursive: true });
    fs.writeFileSync(
      path.join(distDir, 'sline-render.mjs'),
      "export async function main() { console.log(process.env.SLINE_CONFIG_PATH); }\n",
      'utf8'
    );

    const paths = setupDevHook(tempRoot);
    const out = execFileSync(process.execPath, [paths.hookPath], { encoding: 'utf8' }).trim();
    expect(out).toBe(paths.configPath);
  });

  it('writes .sline-dev/agy-settings.json and launches agy with session-only --settings', () => {
    createFakeDist(tempRoot, ['sline-render.mjs']);

    let capturedCmd = '';
    let capturedArgs: string[] = [];
    let capturedOpts: Record<string, any> = {};

    const status = runDevAgy(
      tempRoot,
      ((cmd: string, args: string[], opts: Record<string, any>) => {
        capturedCmd = cmd;
        capturedArgs = args;
        capturedOpts = opts;
        return { status: 0 };
      }) as any,
      ['--model', 'gemini-4-neon']
    );

    const paths = getDevPaths(tempRoot);
    expect(status).toBe(0);
    expect(capturedCmd).toBe('agy');
    expect(capturedArgs).toEqual(['--settings', paths.agySettingsPath, '--model', 'gemini-4-neon']);
    expect(capturedOpts.cwd).toBe(tempRoot);

    const agySettings = JSON.parse(fs.readFileSync(paths.agySettingsPath, 'utf8'));
    expect(agySettings).toEqual({
      statusLine: {
        enabled: true,
        type: 'command',
        command: `node ${paths.hookPath}`
      }
    });
  });
});
