import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import type { SlineConfig } from '@sline/core';

export interface ClaudeStatuslineConfig {
  statusline: {
    items: string[];
    theme?: string;
    separator?: string;
  };
}

/**
 * Formats an SlineConfig instance into Claude Code statusline settings.
 */
export function formatClaudeConfig(config: Partial<SlineConfig>): ClaudeStatuslineConfig {
  const enabledItems = Array.isArray(config.widgets)
    ? config.widgets.filter(w => w && w.enabled).map(w => w.id)
    : [];

  return {
    statusline: {
      items: enabledItems,
      ...(config.theme ? { theme: config.theme } : {}),
      ...(config.separator ? { separator: config.separator } : {})
    }
  };
}

/**
 * Synchronizes configuration with Claude Code settings file.
 */
export function syncClaudeSettings(options: {
  config: Partial<SlineConfig>;
  targetPath?: string;
  homeDir?: string;
  dryRun?: boolean;
}): { targetPath: string; payload: ClaudeStatuslineConfig } {
  const homeDir = options.homeDir || process.env.SLINE_HOME_DIR || os.homedir();
  const targetPath = options.targetPath || path.join(homeDir, '.claude', 'settings.json');
  const payload = formatClaudeConfig(options.config);

  if (!options.dryRun) {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    let existing: Record<string, any> = {};
    if (fs.existsSync(targetPath)) {
      try {
        existing = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
      } catch {
        existing = {};
      }
    }
    const merged = { ...existing, ...payload };
    const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(merged, null, 2) + '\n', 'utf8');
    fs.renameSync(tmpPath, targetPath);
  }

  return { targetPath, payload };
}
