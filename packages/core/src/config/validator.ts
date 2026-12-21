import type {
  SlineConfig,
  WidgetConfig,
  LanguageCode,
  SeparatorType,
  StyleConfig,
  WrapMode,
  PresetDefinition
} from '../types/config.js';
import { DEFAULT_CONFIG, DEFAULT_SCHEMA_URL, DEFAULT_WRAPPING } from './defaults.js';
import { BUILTIN_PRESETS } from './presets.js';
import { normalizeLocaleCode } from '../i18n/loader.js';

const VALID_SEPARATORS: Set<SeparatorType> = new Set([
  'pipe',
  'bullet',
  'slash',
  'dot',
  'none'
]);

const VALID_WRAP_MODES: Set<WrapMode> = new Set([
  'smart-wrap',
  'truncate',
  'none'
]);

const VALID_LABEL_MODES: Set<NonNullable<StyleConfig['labels']>> = new Set([
  'compact',
  'verbose',
  'none'
]);

const VALID_METER_MODES: Set<NonNullable<StyleConfig['meter']>> = new Set([
  'bar',
  'dots',
  'text'
]);

function sanitizeStyle(raw: unknown): StyleConfig | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }
  const obj = raw as Record<string, unknown>;
  const style: StyleConfig = {};
  if (typeof obj.labels === 'string' && VALID_LABEL_MODES.has(obj.labels as NonNullable<StyleConfig['labels']>)) {
    style.labels = obj.labels as StyleConfig['labels'];
  }
  if (typeof obj.meter === 'string' && VALID_METER_MODES.has(obj.meter as NonNullable<StyleConfig['meter']>)) {
    style.meter = obj.meter as StyleConfig['meter'];
  }
  if (typeof obj.meterWidth === 'number' && Number.isFinite(obj.meterWidth) && obj.meterWidth >= 1) {
    style.meterWidth = Math.floor(obj.meterWidth);
  }
  if (typeof obj.showPercentage === 'boolean') {
    style.showPercentage = obj.showPercentage;
  }
  return Object.keys(style).length > 0 ? style : undefined;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  sanitized: SlineConfig;
}

/**
 * Normalizes a widget entry (string or object) into a full WidgetConfig object.
 */
export function normalizeWidgetConfig(entry: unknown): WidgetConfig | null {
  if (typeof entry === 'string') {
    const trimmed = entry.trim();
    if (!trimmed) return null;
    return {
      id: trimmed,
      enabled: true
    };
  }

  if (entry && typeof entry === 'object') {
    const obj = entry as Record<string, unknown>;
    const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
    if (!rawId) return null;

    const enabled = typeof obj.enabled === 'boolean' ? obj.enabled : true;
    const base: WidgetConfig = {
      ...obj,
      id: rawId,
      enabled
    };
    if ('style' in obj) {
      const sanitizedStyle = sanitizeStyle(obj.style);
      if (sanitizedStyle) {
        base.style = sanitizedStyle;
      } else {
        delete base.style;
      }
    }

    if (obj.type === 'command') {
      return {
        ...base,
        type: 'command',
        command: typeof obj.command === 'string' ? obj.command : '',
        timeoutMs: typeof obj.timeoutMs === 'number' ? obj.timeoutMs : undefined,
        prefix: typeof obj.prefix === 'string' ? obj.prefix : undefined,
        suffix: typeof obj.suffix === 'string' ? obj.suffix : undefined,
      };
    }

    return base;
  }

  return null;
}

/**
 * Normalizes a preset definition.
 */
export function normalizePresetDefinition(preset: unknown): PresetDefinition | null {
  if (!preset || typeof preset !== 'object') return null;
  const p = preset as Record<string, unknown>;

  const rawWidgets = Array.isArray(p.widgets) ? p.widgets : [];
  const normalizedWidgets: WidgetConfig[] = [];

  for (const w of rawWidgets) {
    const norm = normalizeWidgetConfig(w);
    if (norm) normalizedWidgets.push(norm);
  }

  const separator = typeof p.separator === 'string' && VALID_SEPARATORS.has(p.separator as SeparatorType)
    ? (p.separator as SeparatorType)
    : undefined;

  const language = typeof p.language === 'string'
    ? normalizeLocaleCode(p.language)
    : undefined;

  let wrapping: PresetDefinition['wrapping'] = undefined;
  if (p.wrapping && typeof p.wrapping === 'object') {
    const wObj = p.wrapping as Record<string, unknown>;
    wrapping = {
      mode: typeof wObj.mode === 'string' && VALID_WRAP_MODES.has(wObj.mode as WrapMode)
        ? (wObj.mode as WrapMode)
        : 'smart-wrap',
      fallbackWidth: typeof wObj.fallbackWidth === 'number' && wObj.fallbackWidth >= 20
        ? wObj.fallbackWidth
        : 80,
      maxLines: typeof wObj.maxLines === 'number' && wObj.maxLines >= 1
        ? wObj.maxLines
        : undefined
    };
  }

  return {
    name: typeof p.name === 'string' ? p.name : undefined,
    description: typeof p.description === 'string' ? p.description : undefined,
    theme: typeof p.theme === 'string' ? p.theme : undefined,
    separator,
    language,
    wrapping,
    style: sanitizeStyle(p.style),
    widgets: normalizedWidgets
  };
}

/**
 * Validates and sanitizes a raw configuration object.
 */
export function validateConfig(raw: unknown): ValidationResult {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      errors: ['Configuration must be a non-null object'],
      sanitized: JSON.parse(JSON.stringify(DEFAULT_CONFIG))
    };
  }

  const input = raw as Record<string, unknown>;

  // Version Check
  if (input.version !== undefined && input.version !== 1) {
    errors.push(`Unsupported configuration version: ${input.version}. Only version 1 is supported.`);
  }
  const version = 1;

  // Language Validation
  const language: LanguageCode = typeof input.language === 'string'
    ? normalizeLocaleCode(input.language)
    : DEFAULT_CONFIG.language;

  // Theme Validation
  const theme = typeof input.theme === 'string' && input.theme.trim()
    ? input.theme.trim()
    : DEFAULT_CONFIG.theme;

  // Separator Validation
  let separator: SeparatorType = DEFAULT_CONFIG.separator;
  if (typeof input.separator === 'string') {
    const s = input.separator.toLowerCase().trim() as SeparatorType;
    if (VALID_SEPARATORS.has(s)) {
      separator = s;
    } else {
      errors.push(`Invalid separator "${input.separator}". Using fallback "${DEFAULT_CONFIG.separator}".`);
    }
  }

  // Wrapping Validation
  let wrapping = { ...DEFAULT_WRAPPING };
  if (input.wrapping && typeof input.wrapping === 'object') {
    const w = input.wrapping as Record<string, unknown>;
    const mode = typeof w.mode === 'string' && VALID_WRAP_MODES.has(w.mode as WrapMode)
      ? (w.mode as WrapMode)
      : DEFAULT_WRAPPING.mode;

    const fallbackWidth = typeof w.fallbackWidth === 'number' && w.fallbackWidth >= 20
      ? w.fallbackWidth
      : DEFAULT_WRAPPING.fallbackWidth;

    const maxLines = typeof w.maxLines === 'number' && w.maxLines >= 1
      ? w.maxLines
      : undefined;

    wrapping = { mode, fallbackWidth, ...(maxLines ? { maxLines } : {}) };
  }

  // Presets Validation
  const presets: Record<string, PresetDefinition> = { ...BUILTIN_PRESETS };
  if (input.presets && typeof input.presets === 'object') {
    const pDict = input.presets as Record<string, unknown>;
    for (const [key, val] of Object.entries(pDict)) {
      const normPreset = normalizePresetDefinition(val);
      if (normPreset) {
        presets[key] = normPreset;
      } else {
        errors.push(`Invalid preset definition for "${key}".`);
      }
    }
  }

  // Active Preset Validation
  let activePreset = typeof input.activePreset === 'string' && input.activePreset.trim()
    ? input.activePreset.trim()
    : DEFAULT_CONFIG.activePreset;

  if (!presets[activePreset]) {
    errors.push(`Active preset "${activePreset}" not found in presets dictionary. Falling back to "default".`);
    activePreset = 'default';
  }

  // Widgets Validation
  let widgets: WidgetConfig[] = [];
  if (Array.isArray(input.widgets)) {
    for (let i = 0; i < input.widgets.length; i++) {
      const entry = input.widgets[i];
      const norm = normalizeWidgetConfig(entry);
      if (norm) {
        widgets.push(norm);
      } else {
        errors.push(`Invalid widget configuration at index ${i}.`);
      }
    }
  } else {
    // If widgets is missing or not an array, use active preset's widgets or default
    const presetWidgets = presets[activePreset]?.widgets || DEFAULT_CONFIG.widgets;
    for (const pw of presetWidgets) {
      const norm = normalizeWidgetConfig(pw);
      if (norm) widgets.push(norm);
    }
  }

  if (widgets.length === 0) {
    widgets = JSON.parse(JSON.stringify(DEFAULT_CONFIG.widgets));
  }

  const style = sanitizeStyle(input.style) ?? presets[activePreset]?.style;

  const sanitized: SlineConfig = {
    $schema: typeof input.$schema === 'string' ? input.$schema : DEFAULT_SCHEMA_URL,
    version,
    activePreset,
    language,
    theme,
    separator,
    ...(style ? { style } : {}),
    wrapping,
    widgets,
    presets
  };

  return {
    valid: errors.length === 0,
    errors,
    sanitized
  };
}

/**
 * Sanitizes any raw input into a guaranteed-valid SlineConfig.
 */
export function sanitizeConfig(raw: unknown): SlineConfig {
  return validateConfig(raw).sanitized;
}
