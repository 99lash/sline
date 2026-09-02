import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createCliProgram, runDoctorDiagnostics, runHeadlessInit } from '../../src/index.js';
import { loadConfig, saveConfig, DEFAULT_CONFIG } from '@sline/core';

describe('CLI Commands & Handlers Unit Tests', () => {
  let tmpDir: string;
  let originalConfigPath: string | undefined;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-test-cli-'));
    originalConfigPath = process.env.SLINE_CONFIG_PATH;
    process.env.SLINE_CONFIG_PATH = path.join(tmpDir, 'config.json');
    saveConfig(DEFAULT_CONFIG, process.env.SLINE_CONFIG_PATH);
  });

  afterEach(() => {
    if (originalConfigPath) {
      process.env.SLINE_CONFIG_PATH = originalConfigPath;
    } else {
      delete process.env.SLINE_CONFIG_PATH;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('creates commander CLI program with all registered subcommands', () => {
    const program = createCliProgram();
    const commandNames = program.commands.map(cmd => cmd.name());
    expect(commandNames).toContain('preset');
    expect(commandNames).toContain('widget');
    expect(commandNames).toContain('theme');
    expect(commandNames).toContain('separator');
    expect(commandNames).toContain('lang');
    expect(commandNames).toContain('doctor');
    expect(commandNames).toContain('preview');
    expect(commandNames).toContain('init');
    expect(commandNames).toContain('dashboard');
  });

  it('executes doctor diagnostics and returns health report', () => {
    const report = runDoctorDiagnostics({ homeDir: tmpDir });
    expect(report.nodeVersionOk).toBe(true);
    expect(typeof report.latencyBenchmarkMs).toBe('number');
    expect(report.latencyBenchmarkMs).toBeLessThan(15);
  });

  it('runs headless initialization with custom preset and theme', () => {
    const res = runHeadlessInit({
      preset: 'minimal',
      theme: 'catppuccin-mocha',
      lang: 'zh-tw',
      homeDir: tmpDir
    });

    expect(res.initialized).toBe(true);
    expect(res.preset).toBe('minimal');
    expect(res.theme).toBe('catppuccin-mocha');
    expect(res.lang).toBe('zh-tw');
    expect(res.hookDeployed).toBe(true);

    const saved = loadConfig();
    expect(saved.language).toBe('zh-tw');
  });
});
