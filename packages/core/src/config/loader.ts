import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import type { SlineConfig } from '../types/config.js';
import { DEFAULT_CONFIG, DEFAULT_CONFIG_DIR, DEFAULT_CONFIG_FILE } from './defaults.js';
import { validateConfig, sanitizeConfig, normalizeWidgetConfig } from './validator.js';

/**
 * Resolves the configuration file path.
 */
export function getConfigPath(customPath?: string): string {
  if (customPath) {
    return path.resolve(customPath);
  }
  if (process.env.SLINE_CONFIG_PATH) {
    return path.resolve(process.env.SLINE_CONFIG_PATH);
  }
  return path.join(os.homedir(), DEFAULT_CONFIG_DIR, DEFAULT_CONFIG_FILE);
}

/**
 * Strips UTF-8 BOM if present in string.
 */
function stripBom(content: string): string {
  if (content.charCodeAt(0) === 0xFEFF) {
    return content.slice(1);
  }
  return content;
}

/**
 * Loads configuration from disk, validating and sanitizing contents.
 * If file does not exist, automatically writes DEFAULT_CONFIG and returns it.
 */
export function loadConfig(customPath?: string): SlineConfig {
  const filePath = getConfigPath(customPath);

  if (!fs.existsSync(filePath)) {
    try {
      saveConfig(DEFAULT_CONFIG, filePath);
    } catch {
      // If saving fails (e.g. read-only filesystem), return default config in-memory
    }
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  try {
    const rawContent = fs.readFileSync(filePath, 'utf8');
    const cleanContent = stripBom(rawContent);
    const parsed = JSON.parse(cleanContent);
    const { sanitized } = validateConfig(parsed);
    return sanitized;
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }
}

/**
 * Saves configuration to disk atomically using temporary file and rename.
 */
export function saveConfig(config: SlineConfig, customPath?: string): void {
  const filePath = getConfigPath(customPath);
  const dirPath = path.dirname(filePath);

  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }

  const { sanitized } = validateConfig(config);
  const jsonContent = JSON.stringify(sanitized, null, 2) + '\n';
  const tmpPath = `${filePath}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;

  try {
    fs.writeFileSync(tmpPath, jsonContent, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    if (fs.existsSync(tmpPath)) {
      try {
        fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup error
      }
    }
    throw err;
  }
}

/**
 * Applies a preset configuration to an existing SlineConfig object.
 */
export function applyPreset(config: SlineConfig, presetName: string): SlineConfig {
  const preset = config.presets[presetName];
  if (!preset) {
    throw new Error(`Preset "${presetName}" does not exist in configuration.`);
  }

  const updated: SlineConfig = {
    ...config,
    activePreset: presetName,
    theme: preset.theme || config.theme,
    separator: preset.separator || config.separator,
    style: preset.style ? { ...preset.style } : config.style,
    language: preset.language || config.language,
    wrapping: preset.wrapping
      ? {
          mode: preset.wrapping.mode || config.wrapping.mode,
          fallbackWidth: preset.wrapping.fallbackWidth || config.wrapping.fallbackWidth,
          ...(preset.wrapping.maxLines ? { maxLines: preset.wrapping.maxLines } : {})
        }
      : config.wrapping,
    widgets: []
  };

  if (Array.isArray(preset.widgets)) {
    for (const w of preset.widgets) {
      const norm = normalizeWidgetConfig(w);
      if (norm) updated.widgets.push(norm);
    }
  }

  if (updated.widgets.length === 0) {
    updated.widgets = JSON.parse(JSON.stringify(DEFAULT_CONFIG.widgets));
  }

  return sanitizeConfig(updated);
}
