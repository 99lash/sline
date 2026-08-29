import type { LanguageCode } from '../types/config.js';

export type SupportedLocale = LanguageCode;

export interface LocaleDictionary {
  widgets: Record<string, string>;
  values: Record<string, string>;
  messages: Record<string, string>;
  vcs?: Record<string, string>;
  sandbox?: Record<string, string>;
  toolConfirm?: Record<string, string>;
  common?: Record<string, string>;
  [section: string]: Record<string, string> | undefined;
}

export type TranslationFunction = (
  key: string,
  fallback?: string,
  params?: Record<string, string | number>
) => string;
