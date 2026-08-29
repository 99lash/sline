import { describe, it, expect } from 'vitest';
import {
  t,
  setLocale,
  getLocale,
  loadLocale,
  normalizeLocaleCode,
  getAvailableLocales,
  createTranslator,
  registerLocale
} from '../src/i18n/index.js';

describe('i18n engine', () => {
  it('normalizes locale aliases correctly', () => {
    expect(normalizeLocaleCode('us')).toBe('en');
    expect(normalizeLocaleCode('en-us')).toBe('en');
    expect(normalizeLocaleCode('jp')).toBe('ja');
    expect(normalizeLocaleCode('ja-JP')).toBe('ja');
    expect(normalizeLocaleCode('zh-TW')).toBe('zh-tw');
    expect(normalizeLocaleCode('zh_TW')).toBe('zh-tw');
    expect(normalizeLocaleCode('zh-HK')).toBe('zh-tw');
    expect(normalizeLocaleCode('es-ES')).toBe('es');
    expect(normalizeLocaleCode('es-MX')).toBe('es');
    expect(normalizeLocaleCode('ph')).toBe('tl');
    expect(normalizeLocaleCode('fil')).toBe('tl');
    expect(normalizeLocaleCode('unknown')).toBe('en');
  });

  it('loads translations for all 5 supported languages', () => {
    const locales = ['en', 'zh-tw', 'ja', 'tl', 'es'];
    for (const loc of locales) {
      const dict = loadLocale(loc);
      expect(dict.widgets).toBeDefined();
      expect(dict.values).toBeDefined();
      expect(dict.messages).toBeDefined();
    }
  });

  it('translates widget keys accurately per locale', () => {
    expect(t('widgets.model-name', undefined, 'en')).toBe('Model:');
    expect(t('widgets.model-name', undefined, 'zh-tw')).toBe('模型:');
    expect(t('widgets.model-name', undefined, 'ja')).toBe('モデル:');
    expect(t('widgets.model-name', undefined, 'tl')).toBe('Modelo:');
    expect(t('widgets.model-name', undefined, 'es')).toBe('Modelo:');
  });

  it('translates status and message values across languages', () => {
    expect(t('values.clean', undefined, 'en')).toBe('clean');
    expect(t('values.clean', undefined, 'zh-tw')).toBe('乾淨');
    expect(t('values.clean', undefined, 'ja')).toBe('クリーン');
    expect(t('values.clean', undefined, 'tl')).toBe('malinis');
    expect(t('values.clean', undefined, 'es')).toBe('limpio');

    expect(t('messages.shortcuts_help', undefined, 'zh-tw')).toBe('? 查看快捷鍵');
  });

  it('supports variable interpolation in templates', () => {
    registerLocale('custom-test', {
      widgets: {},
      values: {},
      messages: {
        greeting: 'Hello {name}, you have {count} messages!'
      }
    });

    expect(t('messages.greeting', { name: 'Alice', count: 3 }, 'custom-test')).toBe(
      'Hello Alice, you have 3 messages!'
    );
  });

  it('falls back to English when key is missing in active locale', () => {
    expect(t('common.na', undefined, 'zh-tw')).toBe('無');
    // Non-existent key falls back to key itself
    expect(t('non_existent.dummy_key', undefined, 'zh-tw')).toBe('non_existent.dummy_key');
    // Fallback string parameter works
    expect(t('non_existent.dummy_key', 'Fallback Value', undefined, 'zh-tw')).toBe('Fallback Value');
  });

  it('supports scoped translator instance via createTranslator', () => {
    const zhTranslator = createTranslator('zh-tw');
    expect(zhTranslator('widgets.quota')).toBe('小時可用:');
    expect(zhTranslator('values.dirty')).toBe('有變更');
  });
});
