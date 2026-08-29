/**
 * loader.ts - i18n Dictionary Loader & String Interpolation
 * Zero external runtime dependencies.
 */

import type { LanguageCode } from '../types/config.js';
import type { LocaleDictionary, SupportedLocale, TranslationFunction } from './types.js';

import enLocale from '../../locales/en.json' with { type: 'json' };
import zhTwLocale from '../../locales/zh-tw.json' with { type: 'json' };
import jaLocale from '../../locales/ja.json' with { type: 'json' };
import tlLocale from '../../locales/tl.json' with { type: 'json' };
import esLocale from '../../locales/es.json' with { type: 'json' };

const BUILTIN_LOCALES: Record<SupportedLocale, LocaleDictionary> = {
  'en': enLocale as LocaleDictionary,
  'zh-tw': zhTwLocale as LocaleDictionary,
  'ja': jaLocale as LocaleDictionary,
  'tl': tlLocale as LocaleDictionary,
  'es': esLocale as LocaleDictionary
};

const LOCALE_ALIASES: Record<string, SupportedLocale> = {
  'us': 'en',
  'en-us': 'en',
  'en_us': 'en',
  'en-gb': 'en',
  'en_gb': 'en',
  'zhtw': 'zh-tw',
  'zh-tw': 'zh-tw',
  'zh_tw': 'zh-tw',
  'zh-hk': 'zh-tw',
  'zh_hk': 'zh-tw',
  'zh-cn': 'zh-tw',
  'zh': 'zh-tw',
  'jp': 'ja',
  'ja-jp': 'ja',
  'ja_jp': 'ja',
  'ph': 'tl',
  'fil': 'tl',
  'tl-ph': 'tl',
  'tl_ph': 'tl',
  'es-es': 'es',
  'es_es': 'es',
  'es-mx': 'es',
  'es_mx': 'es'
};

const customLocales: Record<string, LocaleDictionary> = {};
let currentActiveLocale: SupportedLocale = 'en';

/**
 * Normalizes user-supplied locale codes to canonical SupportedLocale codes.
 */
export function normalizeLocaleCode(code?: string): SupportedLocale {
  if (typeof code !== 'string' || !code) return 'en';
  const clean = code.trim().toLowerCase().replace('_', '-');
  if (clean in BUILTIN_LOCALES) {
    return clean as SupportedLocale;
  }
  if (clean in customLocales) {
    return clean as SupportedLocale;
  }
  if (clean in LOCALE_ALIASES) {
    return LOCALE_ALIASES[clean]!;
  }
  const prefix = clean.split('-')[0] || '';
  if (prefix in BUILTIN_LOCALES) {
    return prefix as SupportedLocale;
  }
  if (prefix in customLocales) {
    return prefix as SupportedLocale;
  }
  if (prefix in LOCALE_ALIASES) {
    return LOCALE_ALIASES[prefix]!;
  }
  return 'en';
}

/**
 * Sets the active global locale.
 */
export function setLocale(locale: string): void {
  currentActiveLocale = normalizeLocaleCode(locale);
}

/**
 * Retrieves the currently active locale code.
 */
export function getLocale(): SupportedLocale {
  return currentActiveLocale;
}

/**
 * Returns all available canonical locale codes.
 */
export function getAvailableLocales(): string[] {
  return Array.from(new Set(Object.keys(BUILTIN_LOCALES).concat(Object.keys(customLocales))));
}

/**
 * Registers or overrides a locale dictionary dynamically.
 */
export function registerLocale(code: string, dict: LocaleDictionary): void {
  customLocales[code.toLowerCase()] = dict;
}

/**
 * Loads a locale dictionary with fallback to English.
 */
export function loadLocale(locale?: string): LocaleDictionary {
  const norm = normalizeLocaleCode(locale);
  return customLocales[norm] || BUILTIN_LOCALES[norm] || BUILTIN_LOCALES['en'];
}

function resolveKeyFromDict(dict: LocaleDictionary, key: string): string | undefined {
  if (!dict) return undefined;
  if (key.includes('.')) {
    const parts = key.split('.');
    let cur: unknown = dict;
    for (const part of parts) {
      if (cur && typeof cur === 'object') {
        const obj = cur as Record<string, unknown>;
        if (part in obj) {
          cur = obj[part];
        } else {
          // Try snake_case vs kebab-case variation
          const altPartSnake = part.replace(/-/g, '_');
          const altPartKebab = part.replace(/_/g, '-');
          if (altPartSnake in obj) {
            cur = obj[altPartSnake];
          } else if (altPartKebab in obj) {
            cur = obj[altPartKebab];
          } else {
            return undefined;
          }
        }
      } else {
        return undefined;
      }
    }
    return typeof cur === 'string' ? cur : undefined;
  }
  const direct = dict[key];
  return typeof direct === 'string' ? direct : undefined;
}

/**
 * Translates a key path (e.g. 'widgets.quota' or 'values.clean') with variable interpolation.
 * Supports overloaded arguments for fallback string, params, and explicit locale.
 */
export function t(
  key: string,
  arg2?: string | Record<string, string | number>,
  arg3?: Record<string, string | number> | string,
  arg4?: string
): string {
  let fallback: string | undefined;
  let params: Record<string, string | number> | undefined;
  let localeCode: string | undefined;

  if (typeof arg2 === 'string') {
    fallback = arg2;
    if (typeof arg3 === 'object' && arg3 !== null) {
      params = arg3 as Record<string, string | number>;
      if (typeof arg4 === 'string') {
        localeCode = arg4;
      }
    } else if (typeof arg3 === 'string') {
      localeCode = arg3;
    }
  } else if (typeof arg2 === 'object' && arg2 !== null) {
    params = arg2 as Record<string, string | number>;
    if (typeof arg3 === 'string') {
      localeCode = arg3;
    }
  } else if (arg2 === undefined) {
    if (typeof arg3 === 'object' && arg3 !== null) {
      params = arg3 as Record<string, string | number>;
      if (typeof arg4 === 'string') {
        localeCode = arg4;
      }
    } else if (typeof arg3 === 'string') {
      localeCode = arg3;
    } else if (typeof arg4 === 'string') {
      localeCode = arg4;
    }
  }

  const targetLocale = localeCode || currentActiveLocale;
  const dict = loadLocale(targetLocale);
  const fallbackDict = BUILTIN_LOCALES['en'];

  let translation = resolveKeyFromDict(dict, key);
  if (!translation && dict !== fallbackDict) {
    translation = resolveKeyFromDict(fallbackDict, key);
  }
  if (!translation) {
    translation = fallback !== undefined ? fallback : key;
  }

  if (params) {
    for (const [pKey, pVal] of Object.entries(params)) {
      const regex = new RegExp(`\\{\\{?\\s*${pKey}\\s*\\}?}`, 'g');
      translation = translation.replace(regex, String(pVal));
    }
  }

  return translation;
}

/**
 * Creates a scoped translator bound to a specific language code.
 */
export function createTranslator(locale: LanguageCode | string): TranslationFunction {
  const norm = normalizeLocaleCode(locale);
  return (key: string, fallback?: string, params?: Record<string, string | number>): string => {
    return t(key, fallback, params, norm);
  };
}
