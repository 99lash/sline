import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * Resolves worktree-local paths used for isolated dev TUI and agy hook execution.
 */
export function getDevPaths(rootDir = process.cwd()) {
  const resolvedRoot = path.resolve(rootDir);
  const devDir = path.join(resolvedRoot, '.sline-dev');
  const geminiDir = path.join(resolvedRoot, '.gemini');
  return {
    rootDir: resolvedRoot,
    devDir,
    configPath: path.join(devDir, 'config.json'),
    homeDir: path.join(devDir, 'home'),
    workspaceDir: path.join(devDir, 'workspace'),
    hookPath: path.join(devDir, 'hook.mjs'),
    agySettingsPath: path.join(devDir, 'agy-settings.json'),
    geminiDir,
    geminiSettingsPath: path.join(geminiDir, 'settings.json'),
    cliEntryPath: path.join(resolvedRoot, 'packages', 'sline', 'dist', 'index.js'),
    renderDistPath: path.join(resolvedRoot, 'packages', 'sline', 'dist', 'sline-render.mjs')
  };
}

/**
 * Ensures the required built dist artifact exists before launching dev tools.
 */
export function assertBuiltArtifact(targetPath) {
  if (!fs.existsSync(targetPath)) {
    throw new Error(`Missing built artifact at ${targetPath}. Run "pnpm build" first.`);
  }
}

/**
 * Generates the worktree-local .sline-dev/hook.mjs wrapper and links it in .gemini/settings.json.
 */
export function setupDevHook(rootDir = process.cwd()) {
  const paths = getDevPaths(rootDir);
  assertBuiltArtifact(paths.renderDistPath);

  fs.mkdirSync(paths.devDir, { recursive: true });
  fs.mkdirSync(paths.geminiDir, { recursive: true });

  const hookWrapper = [
    "import path from 'node:path';",
    "import { fileURLToPath } from 'node:url';",
    '',
    'const dir = path.dirname(fileURLToPath(import.meta.url));',
    "process.env.SLINE_CONFIG_PATH = path.join(dir, 'config.json');",
    "const { main } = await import('../packages/sline/dist/sline-render.mjs');",
    'await main();',
    ''
  ].join('\n');

  fs.writeFileSync(paths.hookPath, hookWrapper, 'utf8');

  let existingSettings = {};
  if (fs.existsSync(paths.geminiSettingsPath)) {
    const raw = fs.readFileSync(paths.geminiSettingsPath, 'utf8').trim();
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error(`Expected JSON object in ${paths.geminiSettingsPath}`);
      }
      existingSettings = parsed;
    }
  }

  const command = paths.hookPath.includes(' ')
    ? `node "${paths.hookPath}"`
    : `node ${paths.hookPath}`;

  const updatedSettings = {
    ...existingSettings,
    statusLine: {
      ...(existingSettings.statusLine && typeof existingSettings.statusLine === 'object'
        ? existingSettings.statusLine
        : {}),
      enabled: true,
      type: 'command',
      command
    }
  };

  const agySettings = {
    statusLine: {
      enabled: true,
      type: 'command',
      command
    }
  };

  fs.writeFileSync(paths.agySettingsPath, `${JSON.stringify(agySettings, null, 2)}\n`, 'utf8');
  fs.writeFileSync(paths.geminiSettingsPath, `${JSON.stringify(updatedSettings, null, 2)}\n`, 'utf8');

  return paths;
}

/**
 * Launches Antigravity CLI (agy) with session-only --settings pointing to this worktree's hook.
 * Never modifies ~/.gemini/antigravity-cli/settings.json or ~/.config/sline/config.json.
 */
export function runDevAgy(rootDir = process.cwd(), spawnFn = spawnSync, extraArgs = []) {
  const paths = setupDevHook(rootDir);
  const result = spawnFn('agy', ['--settings', paths.agySettingsPath, ...extraArgs], {
    cwd: paths.rootDir,
    stdio: 'inherit',
    env: process.env
  });

  if (result.error) {
    throw result.error;
  }

  return typeof result.status === 'number' ? result.status : 0;
}

/**
 * Launches the worktree-built sline TUI dashboard isolated to .sline-dev/config.json.
 */
export function runDevTui(rootDir = process.cwd(), spawnFn = spawnSync) {
  const paths = getDevPaths(rootDir);
  assertBuiltArtifact(paths.cliEntryPath);
  fs.mkdirSync(paths.devDir, { recursive: true });
  fs.mkdirSync(paths.homeDir, { recursive: true });
  fs.mkdirSync(paths.workspaceDir, { recursive: true });

  const result = spawnFn(process.execPath, [paths.cliEntryPath, 'dashboard'], {
    cwd: paths.rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      SLINE_CONFIG_PATH: paths.configPath,
      SLINE_HOME_DIR: paths.homeDir,
      SLINE_WORKSPACE_DIR: paths.workspaceDir
    }
  });

  if (result.error) {
    throw result.error;
  }

  return typeof result.status === 'number' ? result.status : 0;
}

function main() {
  const subcommand = process.argv[2];
  if (subcommand === 'tui') {
    const exitCode = runDevTui();
    process.exit(exitCode);
  }

  if (subcommand === 'hook') {
    const paths = setupDevHook();
    console.log(`Linked worktree hook -> ${paths.hookPath}`);
    console.log(`Isolated config path -> ${paths.configPath}`);
    console.log(`Session agy settings -> ${paths.agySettingsPath}`);
    console.log(`Updated settings -> ${paths.geminiSettingsPath}`);
    console.log(`Run "pnpm dev:agy" (or "agy --settings ${paths.agySettingsPath}") to preview this branch statusline in agy without modifying global settings.`);
    return;
  }

  if (subcommand === 'agy') {
    const exitCode = runDevAgy(process.cwd(), spawnSync, process.argv.slice(3));
    process.exit(exitCode);
  }

  console.error('Usage: node scripts/dev.mjs <tui|hook|agy>');
  process.exit(1);
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  main();
}
