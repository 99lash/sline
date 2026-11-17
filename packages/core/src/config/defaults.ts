import type { SlineConfig, WrappingConfig } from '../types/config.js';
import { BUILTIN_PRESETS } from './presets.js';

export const DEFAULT_CONFIG_DIR = '.config/sline';
export const DEFAULT_CONFIG_FILE = 'config.json';
export const DEFAULT_SCHEMA_URL = 'https://raw.githubusercontent.com/99lash/sline/main/packages/core/schema.json';

export const DEFAULT_WRAPPING: WrappingConfig = {
  mode: 'smart-wrap',
  fallbackWidth: 80
};

export const DEFAULT_CONFIG: SlineConfig = {
  $schema: DEFAULT_SCHEMA_URL,
  version: 1,
  activePreset: 'default',
  language: 'en',
  theme: 'antigravity-neon',
  separator: 'pipe',
  style: { labels: 'compact', meter: 'bar' },
  wrapping: { ...DEFAULT_WRAPPING },
  widgets: [
    { id: 'model-name', enabled: true },
    { id: 'quota', enabled: true, showResetTimer: true },
    { id: 'context-used', enabled: true },
    { id: 'git-branch', enabled: true },
    { id: 'vcs-dirty', enabled: true },
    { id: 'memory-usage', enabled: true }
  ],
  presets: { ...BUILTIN_PRESETS }
};

export function getDefaultConfig(): SlineConfig {
  return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
}
