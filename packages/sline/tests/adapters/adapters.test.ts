import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  syncAntigravitySettings,
  registerTrustedHook,
  verifyTrustedHook,
  formatClaudeConfig,
  syncClaudeSettings,
  deployHookFiles
} from '../../src/adapters/index.js';
import { DEFAULT_CONFIG } from '@sline/core';

describe('Adapters Unit Tests', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-test-adapters-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('3-Tier Antigravity Settings Syncer', () => {
    it('synchronizes settings across cliGlobal, userGlobal, and workspace', () => {
      const workspaceDir = path.join(tmpDir, 'workspace');
      fs.mkdirSync(path.join(workspaceDir, '.gemini'), { recursive: true });

      const res = syncAntigravitySettings({
        homeDir: tmpDir,
        workspaceDir,
        config: DEFAULT_CONFIG
      });

      expect(fs.existsSync(res.cliGlobalPath)).toBe(true);
      expect(fs.existsSync(res.userGlobalPath)).toBe(true);
      expect(fs.existsSync(res.workspacePath!)).toBe(true);

      const cliData = JSON.parse(fs.readFileSync(res.cliGlobalPath, 'utf8'));
      expect(cliData.statusLine.enabled).toBe(true);
      expect(cliData.statusLine.command).toContain('sline-render.mjs');
      expect(cliData.ui.language).toBe(DEFAULT_CONFIG.language);
      expect(Array.isArray(cliData.ui.footer.items)).toBe(true);
    });

    it('preserves preexisting settings in settings.json during sync', () => {
      const cliPath = path.join(tmpDir, '.gemini', 'antigravity-cli', 'settings.json');
      fs.mkdirSync(path.dirname(cliPath), { recursive: true });
      fs.writeFileSync(cliPath, JSON.stringify({ customSetting: 'preserved', ui: { theme: 'dark' } }), 'utf8');

      syncAntigravitySettings({
        homeDir: tmpDir,
        config: DEFAULT_CONFIG
      });

      const updated = JSON.parse(fs.readFileSync(cliPath, 'utf8'));
      expect(updated.customSetting).toBe('preserved');
      expect(updated.statusLine.enabled).toBe(true);
    });
  });

  describe('Trusted Hooks Manager', () => {
    it('registers exact and alias paths across workspace, home, and wildcard', () => {
      const workspaceDir = path.join(tmpDir, 'ws');
      fs.mkdirSync(workspaceDir, { recursive: true });

      const res = registerTrustedHook({
        homeDir: tmpDir,
        workspaceDir
      });

      expect(fs.existsSync(res.trustedHooksPath)).toBe(true);
      const data = JSON.parse(fs.readFileSync(res.trustedHooksPath, 'utf8'));
      expect(data['*']).toBeDefined();
      expect(data[workspaceDir]).toBeDefined();
      expect(data[tmpDir]).toBeDefined();
      expect(data['*'].some((c: string) => c.startsWith('statusLine:'))).toBe(true);
    });

    it('prevents duplicate hook registrations on multiple executions', () => {
      registerTrustedHook({ homeDir: tmpDir });
      registerTrustedHook({ homeDir: tmpDir });

      const data = JSON.parse(fs.readFileSync(path.join(tmpDir, '.gemini', 'trusted_hooks.json'), 'utf8'));
      const starEntries = data['*'];
      const uniqueEntries = Array.from(new Set(starEntries));
      expect(starEntries.length).toBe(uniqueEntries.length);
    });

    it('verifies trusted status correctly', () => {
      expect(verifyTrustedHook({ homeDir: tmpDir })).toBe(false);
      registerTrustedHook({ homeDir: tmpDir });
      expect(verifyTrustedHook({ homeDir: tmpDir })).toBe(true);
    });
  });

  describe('Claude Code Adapter', () => {
    it('formats active statusline configuration for Claude Code', () => {
      const claudeCfg = formatClaudeConfig(DEFAULT_CONFIG);
      expect(claudeCfg.statusline).toBeDefined();
      expect(Array.isArray(claudeCfg.statusline.items)).toBe(true);
      expect(claudeCfg.statusline.theme).toBe(DEFAULT_CONFIG.theme);
      expect(claudeCfg.statusline.separator).toBe(DEFAULT_CONFIG.separator);
    });

    it('writes Claude settings to disk correctly', () => {
      const targetPath = path.join(tmpDir, '.claude', 'settings.json');
      const res = syncClaudeSettings({
        config: DEFAULT_CONFIG,
        targetPath,
        homeDir: tmpDir
      });

      expect(fs.existsSync(res.targetPath)).toBe(true);
      const data = JSON.parse(fs.readFileSync(res.targetPath, 'utf8'));
      expect(data.statusline.items).toBeDefined();
    });
  });

  describe('Standalone Hook Deployment', () => {
    it('creates target hooks directory and copies hook files', () => {
      const targetHooks = path.join(tmpDir, '.gemini', 'antigravity-cli', 'hooks');
      const res = deployHookFiles({
        targetDir: targetHooks,
        homeDir: tmpDir
      });

      expect(fs.existsSync(res.renderHookPath)).toBe(true);
      expect(fs.existsSync(res.quotaHookPath)).toBe(true);
    });
  });
});
