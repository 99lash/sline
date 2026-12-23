import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { Command } from 'commander';
import { DEFAULT_CONFIG } from '@sline/core';
import { renderStatuslineSync } from '../../hook/render.js';
import { getAntigravityHooksDir, verifyTrustedHook } from '../../adapters/index.js';

export interface DoctorReport {
  nodeVersionOk: boolean;
  nodeVersion: string;
  hookFileExists: boolean;
  hookPath: string;
  settingsSynced: boolean;
  trustedHooksRegistered: boolean;
  gitAvailable: boolean;
  latencyBenchmarkMs: number;
  allHealthy: boolean;
}

export function runDoctorDiagnostics(options: { homeDir?: string } = {}): DoctorReport {
  const homeDir = options.homeDir || process.env.SLINE_HOME_DIR || os.homedir();
  const majorNode = parseInt(process.versions.node.split('.')[0] || '18', 10);
  const nodeVersionOk = majorNode >= 18;

  const hooksDir = getAntigravityHooksDir(homeDir);
  const hookPath = path.join(hooksDir, 'sline-render.mjs');
  const hookFileExists = fs.existsSync(hookPath);

  // Settings check
  const cliSettingsPath = path.join(homeDir, '.gemini', 'antigravity-cli', 'settings.json');
  const userSettingsPath = path.join(homeDir, '.gemini', 'settings.json');
  let settingsSynced = false;
  if (fs.existsSync(cliSettingsPath) || fs.existsSync(userSettingsPath)) {
    settingsSynced = true;
  }

  // Trusted hooks check
  const trustedHooksRegistered = verifyTrustedHook({ homeDir, hookPath });

  // Git check
  let gitAvailable = false;
  try {
    execSync('git --version', { stdio: 'ignore', timeout: 1000 });
    gitAvailable = true;
  } catch {
    gitAvailable = false;
  }

  // Latency benchmark
  const start = process.hrtime.bigint();
  const dummyPayload = { model: { display_name: 'Gemini Neon (High)' } };
  for (let i = 0; i < 5; i++) {
    renderStatuslineSync(DEFAULT_CONFIG, dummyPayload as any);
  }
  const end = process.hrtime.bigint();
  const latencyBenchmarkMs = Number(end - start) / (1_000_000 * 5);

  const allHealthy = nodeVersionOk && latencyBenchmarkMs < 15;

  return {
    nodeVersionOk,
    nodeVersion: process.versions.node,
    hookFileExists,
    hookPath,
    settingsSynced,
    trustedHooksRegistered,
    gitAvailable,
    latencyBenchmarkMs: Math.round(latencyBenchmarkMs * 100) / 100,
    allHealthy
  };
}

export function createDoctorCommand(): Command {
  return new Command('doctor')
    .description('Run system health diagnostics and latency benchmark')
    .option('--json', 'Output diagnostics as JSON')
    .action((opts) => {
      const report = runDoctorDiagnostics();

      if (opts.json) {
        console.log(JSON.stringify(report, null, 2));
        return;
      }

      console.log('\nsline System Diagnostics & Health Check:');
      console.log('──────────────────────────────────────────────────');
      console.log(` ${report.nodeVersionOk ? '✓' : '✗'} Node.js Runtime Version: ${report.nodeVersion} (Required: >= 18.0.0)`);
      console.log(` ${report.hookFileExists ? '✓' : '⚠️'} Standalone Fast Hook: ${report.hookPath} (${report.hookFileExists ? 'Present' : 'Not Deployed'})`);
      console.log(` ${report.settingsSynced ? '✓' : '⚠️'} 3-Tier Antigravity Settings: ${report.settingsSynced ? 'Configured' : 'Pending'}`);
      console.log(` ${report.trustedHooksRegistered ? '✓' : '⚠️'} Trusted Hooks Registry: ${report.trustedHooksRegistered ? 'Registered' : 'Pending'}`);
      console.log(` ${report.gitAvailable ? '✓' : '⚠️'} Git CLI Availability: ${report.gitAvailable ? 'Available' : 'Not Found in PATH'}`);
      console.log(` ${report.latencyBenchmarkMs < 15 ? '✓' : '✗'} Rendering Latency Benchmark: ${report.latencyBenchmarkMs}ms (Budget: <15.0ms)`);
      console.log('──────────────────────────────────────────────────');

      if (report.allHealthy) {
        console.log('✨ All systems operational and ready.\n');
      } else {
        console.log('⚠️  Some diagnostics flagged warnings. Run "sline init --yes" to repair.\n');
      }
    });
}
