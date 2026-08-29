import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  // Config & Presets
  validateConfig,
  getDefaultConfig,
  getPreset,
  getAvailablePresets,
  BUILTIN_PRESETS,
  // Themes & Grading
  BUILTIN_THEMES,
  getTheme,
  getAvailableThemes,
  calculateColorTier,
  getGradedColor,
  hexToRgb,
  hexToAnsiFg,
  hexToAnsiBg,
  // Formatters
  stripAnsi,
  getCharacterWidth,
  getDisplayWidth,
  padEndDisplay,
  padStartDisplay,
  truncateDisplay,
  smartWrap,
  formatStatusLine,
  formatSeparators,
  SEPARATORS,
  // i18n
  t,
  setLocale,
  getLocale,
  loadLocale,
  normalizeLocaleCode,
  registerLocale,
  createTranslator,
  getAvailableLocales,
  // Widgets & Registry
  WidgetRegistry,
  defaultWidgetRegistry,
  STANDARD_WIDGETS,
  runCustomCommand,
  renderCommandWidget,
  // Types
  type SlineConfig,
  type WidgetContext,
  type CommandWidgetConfig,
} from '../src/index.js';

describe('Empirical Challenger - In-Depth Verification of @sline/core', () => {
  const mockContext: WidgetContext = {
    theme: BUILTIN_THEMES['antigravity-neon']!,
    language: 'en',
    t: createTranslator('en'),
    meta: {
      model: { name: 'claude-3-5-sonnet-20241022', vendor: 'anthropic' },
      quota: {
        fiveHour: { remainingPercentage: 85, resetInSeconds: 7200 },
        weekly: { geminiRemaining: 90, thirdPartyRemaining: 75, resetInSeconds: 86400 }
      },
      context: { usedPercentage: 42, inputTokens: 42000, outputTokens: 8000, totalTokens: 50000 },
      vcs: { branch: 'main', dirty: false, type: 'git' },
      system: { rssBytes: 150 * 1024 * 1024, memoryFormatted: '150MB', cliVersion: '1.0.0' },
      agent: {
        state: 'working',
        profile: 'developer',
        sandbox: 'on (net)',
        toolConfirmationPending: false,
        pendingInputCount: 0,
        backgroundTasksCount: 2,
        subagentsCount: 3,
        artifactsCount: 5,
        conversationId: 'abc123456789'
      },
      account: { email: 'user@example.com', planTier: 'Pro' },
      project: { name: 'sline', path: '/home/ash/Documents/projects/sline' }
    }
  };

  // =========================================================================
  // 1. i18n Fallback Cascades & Multi-Locale Matrix
  // =========================================================================
  describe('i18n Fallback Cascades Across All 5 Languages', () => {
    beforeEach(() => {
      setLocale('en');
    });

    const allLocales = ['en', 'zh-tw', 'ja', 'tl', 'es'] as const;

    it('loads dictionaries for all 5 canonical languages without empty entries', () => {
      for (const loc of allLocales) {
        const dict = loadLocale(loc);
        expect(dict).toBeDefined();
        expect(typeof dict).toBe('object');
        expect(dict.widgets).toBeDefined();
        expect(dict.values).toBeDefined();
      }
    });

    it('normalizes extensive locale aliases correctly', () => {
      expect(normalizeLocaleCode('en-US')).toBe('en');
      expect(normalizeLocaleCode('en_US')).toBe('en');
      expect(normalizeLocaleCode('us')).toBe('en');
      expect(normalizeLocaleCode('zh-TW')).toBe('zh-tw');
      expect(normalizeLocaleCode('zh_TW')).toBe('zh-tw');
      expect(normalizeLocaleCode('zh-HK')).toBe('zh-tw');
      expect(normalizeLocaleCode('zh-CN')).toBe('zh-tw');
      expect(normalizeLocaleCode('zh')).toBe('zh-tw');
      expect(normalizeLocaleCode('ja-JP')).toBe('ja');
      expect(normalizeLocaleCode('ja_JP')).toBe('ja');
      expect(normalizeLocaleCode('jp')).toBe('ja');
      expect(normalizeLocaleCode('tl-PH')).toBe('tl');
      expect(normalizeLocaleCode('fil')).toBe('tl');
      expect(normalizeLocaleCode('ph')).toBe('tl');
      expect(normalizeLocaleCode('es-ES')).toBe('es');
      expect(normalizeLocaleCode('es-MX')).toBe('es');
      expect(normalizeLocaleCode('unknown-LANG')).toBe('en');
      expect(normalizeLocaleCode('')).toBe('en');
      expect(normalizeLocaleCode(undefined)).toBe('en');
    });

    it('translates common keys across all 5 languages', () => {
      for (const loc of allLocales) {
        setLocale(loc);
        const quotaLabel = t('widgets.quota');
        const cleanVal = t('values.clean');
        const dirtyVal = t('values.dirty');

        expect(quotaLabel).toBeTruthy();
        expect(cleanVal).toBeTruthy();
        expect(dirtyVal).toBeTruthy();
        expect(quotaLabel).not.toBe('widgets.quota');
      }
    });

    it('falls back from non-English locales to English when key is missing in target locale', () => {
      // Register a mock locale that only has one key
      registerLocale('incomplete-loc', {
        widgets: {
          quota: 'Incomplete Quota'
        }
      } as any);

      setLocale('incomplete-loc');
      // Key present in incomplete-loc
      expect(t('widgets.quota')).toBe('Incomplete Quota');
      // Key missing in incomplete-loc but present in en
      expect(t('values.clean')).toBe(t('values.clean', undefined, undefined, 'en'));
      expect(t('widgets.model_name')).toBe(t('widgets.model_name', undefined, undefined, 'en'));
    });

    it('falls back to provided fallback string or key name when key is missing in all dictionaries', () => {
      setLocale('ja');
      // Missing in ja and missing in en
      expect(t('nonexistent.deeply.nested.key')).toBe('nonexistent.deeply.nested.key');
      expect(t('nonexistent.deeply.nested.key', 'My Custom Fallback')).toBe('My Custom Fallback');
    });

    it('handles kebab-case and snake_case interchangeable resolution', () => {
      for (const loc of allLocales) {
        setLocale(loc);
        const snake = t('widgets.model_name');
        const kebab = t('widgets.model-name');
        expect(snake).toBe(kebab);
        expect(snake).not.toBe('widgets.model_name');
      }
    });

    it('handles variable interpolation with various syntax and missing params', () => {
      // Direct key interpolation
      registerLocale('interpol-test', {
        msg: 'Hello {name}, you have {count} items in {{folder}}!',
        msgNoBraces: 'No vars here'
      } as any);
      setLocale('interpol-test');

      const res = t('msg', { name: 'Alice', count: 42, folder: 'src' });
      expect(res).toBe('Hello Alice, you have 42 items in src!');

      // Missing some parameters leaves unchanged or intact
      const partial = t('msg', { name: 'Bob' });
      expect(partial).toContain('Hello Bob');
      expect(partial).toContain('{count}');

      // Overloaded variations
      const withFallbackAndParams = t('msg', 'Fallback', { name: 'Charlie', count: 99, folder: 'root' }, 'interpol-test');
      expect(withFallbackAndParams).toBe('Hello Charlie, you have 99 items in root!');

      const fallbackActive = t('missing.key', 'Hello {target}', { target: 'World' });
      expect(fallbackActive).toBe('Hello World');
    });

    it('createTranslator creates isolated translator instances bound to given locale', () => {
      const tZh = createTranslator('zh-tw');
      const tJa = createTranslator('ja');
      const tEn = createTranslator('en');

      expect(tZh('values.clean')).not.toBe(tJa('values.clean'));
      expect(tEn('values.clean')).toBe('clean');
    });
  });

  // =========================================================================
  // 2. Custom Command Runner Failure Boundaries & Timeouts
  // =========================================================================
  describe('Custom Command Runner Timeout & Failure Boundaries', () => {
    it('executes fast commands and trims stdout cleanly', async () => {
      const res = await runCustomCommand('node -e "console.log(\'  sline-custom-output  \\nline2\')"', {
        timeoutMs: 1000
      });
      expect(res.exitCode).toBe(0);
      expect(res.stdout).toBe('sline-custom-output  \nline2');
      expect(res.durationMs).toBeGreaterThanOrEqual(0);
    });

    it('renders command widget with prefix, suffix, and custom color', async () => {
      const config: CommandWidgetConfig = {
        id: 'cmd-test',
        type: 'command',
        enabled: true,
        command: 'node -e "console.log(\'v1.2.3\')"',
        label: 'VER',
        prefix: '[',
        suffix: ']',
        color: '#ff00ff',
        timeoutMs: 1000
      };

      const result = await renderCommandWidget(config, mockContext);
      expect(result.isEmpty).toBe(false);
      expect(result.value).toBe('[v1.2.3]');
      expect(result.rawText).toBe('VER: [v1.2.3]');
      expect(result.color).toBe('#ff00ff');
      expect(stripAnsi(result.formattedText)).toBe('VER: [v1.2.3]');
    });

    it('handles non-zero exit code without throwing unhandled exceptions', async () => {
      const res = await runCustomCommand('node -e "process.exit(7)"', { timeoutMs: 1000 });
      expect(res.exitCode).toBe(7);

      const config: CommandWidgetConfig = {
        id: 'cmd-fail',
        type: 'command',
        enabled: true,
        command: 'node -e "process.exit(7)"',
        timeoutMs: 1000
      };
      const result = await renderCommandWidget(config, mockContext);
      expect(result.isEmpty).toBe(true);
      expect(result.value).toBe('');
      expect(result.rawText).toBe('');
    });

    it('handles command timeout without blocking or hanging', async () => {
      const startTime = Date.now();
      const res = await runCustomCommand('node -e "setTimeout(()=>{}, 5000)"', { timeoutMs: 80 });
      const elapsed = Date.now() - startTime;

      expect(res.exitCode).not.toBe(0);
      expect(elapsed).toBeLessThan(1500); // Successfully aborted around 80ms

      const config: CommandWidgetConfig = {
        id: 'cmd-timeout',
        type: 'command',
        enabled: true,
        command: 'node -e "setTimeout(()=>{}, 5000)"',
        timeoutMs: 80
      };
      const widgetRes = await renderCommandWidget(config, mockContext);
      expect(widgetRes.isEmpty).toBe(true);
    });

    it('handles empty / disabled command widgets gracefully', async () => {
      const disabledConfig: CommandWidgetConfig = {
        id: 'cmd-disabled',
        type: 'command',
        enabled: false,
        command: 'echo "test"'
      };
      const resDisabled = await renderCommandWidget(disabledConfig, mockContext);
      expect(resDisabled.isEmpty).toBe(true);

      const emptyCmdConfig: CommandWidgetConfig = {
        id: 'cmd-empty',
        type: 'command',
        enabled: true,
        command: ''
      };
      const resEmpty = await renderCommandWidget(emptyCmdConfig, mockContext);
      expect(resEmpty.isEmpty).toBe(true);
    });

    it('handles command execution in custom cwd', async () => {
      const res = await runCustomCommand('node -e "console.log(process.cwd())"', {
        cwd: '/home/ash/Documents/projects/sline/packages/core'
      });
      expect(res.exitCode).toBe(0);
      expect(res.stdout).toBe('/home/ash/Documents/projects/sline/packages/core');
    });

    it('handles invalid / non-existent command gracefully without crash', async () => {
      const res = await runCustomCommand('__non_existent_binary_xyz_12345__');
      expect(res.exitCode).not.toBe(0);
    });
  });

  // =========================================================================
  // 3. CJK East Asian Width, Emoji & ANSI Formatting Stress
  // =========================================================================
  describe('CJK East Asian Width, Emoji & ANSI Formatting Boundaries', () => {
    it('calculates width accurately for ASCII, fullwidth CJK, symbols, and emojis', () => {
      expect(getDisplayWidth('hello')).toBe(5);
      expect(getDisplayWidth('繁體中文')).toBe(8); // 4 chars * 2 cols = 8
      expect(getDisplayWidth('日本語テスト')).toBe(12); // 6 chars * 2 cols = 12
      expect(getDisplayWidth('🤖 ⚡ 🧠 📦')).toBe(11); // 4 emojis (2 cols each = 8) + 3 spaces (3 cols) = 11
      expect(getDisplayWidth('ｶﾀｶﾅ')).toBe(4); // Halfwidth katakana = 1 col each
      expect(getDisplayWidth('\uFEFFhello')).toBe(5); // BOM is 0 width
    });

    it('strips complex ANSI escape sequences correctly', () => {
      const colored = '\x1b[38;2;87;202;255m\x1b[1mNeon Text\x1b[0m \x1b[48;5;235mBackground\x1b[0m';
      expect(stripAnsi(colored)).toBe('Neon Text Background');
      expect(getDisplayWidth(colored)).toBe('Neon Text Background'.length);
    });

    it('pads display width considering multi-byte CJK width', () => {
      const text = '繁體'; // 4 columns
      const padded = padEndDisplay(text, 10);
      expect(getDisplayWidth(padded)).toBe(10);
      expect(padded).toBe('繁體      ');

      const paddedStart = padStartDisplay(text, 10);
      expect(getDisplayWidth(paddedStart)).toBe(10);
      expect(paddedStart).toBe('      繁體');
    });

    it('truncates at wide character boundaries without splitting multi-column chars or overshooting maxWidth', () => {
      const text = '繁體中文測試'; // 12 columns
      // Max width 7: ellipsis '...' is 3 cols, available is 4 cols. '繁體' is 4 cols. Result: '繁體...'
      const truncated = truncateDisplay(text, 7, '...');
      expect(getDisplayWidth(truncated)).toBeLessThanOrEqual(7);
      expect(truncated).toBe('繁體...');

      // Max width 6: ellipsis is 3 cols, available 3 cols. '繁' is 2 cols. Next '體' needs 2 (total 4 > 3). Result: '繁...'
      const truncated6 = truncateDisplay(text, 6, '...');
      expect(getDisplayWidth(truncated6)).toBeLessThanOrEqual(6);
      expect(truncated6).toBe('繁...');
    });

    it('wraps badges cleanly across rows without trailing orphan separators', () => {
      const badges = ['[Model: Claude]', '[Quota: 85%]', '[Context: 42%]', '[Git: main]', '[Memory: 150MB]'];
      const wrapped = smartWrap(badges, {
        mode: 'smart-wrap',
        termWidth: 35,
        separator: ' | '
      });

      expect(wrapped.length).toBeGreaterThanOrEqual(1);
      for (const line of wrapped) {
        expect(getDisplayWidth(line)).toBeLessThanOrEqual(35);
      }
    });
  });

  // =========================================================================
  // 4. Widget Registry & All 26 Standard Widgets
  // =========================================================================
  describe('Widget Registry & 26 Standard Widgets Full Coverage', () => {
    it('registers all 26 standard widgets in registry by default', () => {
      const registry = new WidgetRegistry();
      expect(registry.getAll().length).toBeGreaterThanOrEqual(26);
      for (const w of STANDARD_WIDGETS) {
        expect(registry.has(w.id)).toBe(true);
      }
    });

    it('renders all 26 standard widgets with valid mockContext without throwing', async () => {
      const registry = defaultWidgetRegistry;
      for (const widgetDef of registry.getAll()) {
        const res = await registry.renderWidget(widgetDef.id, mockContext);
        expect(res).toBeDefined();
        expect(typeof res.id).toBe('string');
        expect(typeof res.rawText).toBe('string');
        expect(typeof res.formattedText).toBe('string');
        expect(typeof res.isEmpty).toBe('boolean');
      }
    });

    it('returns empty result for unknown widget ID', async () => {
      const registry = defaultWidgetRegistry;
      const res = await registry.renderWidget('unknown-widget-xyz' as any, mockContext);
      expect(res.isEmpty).toBe(true);
      expect(res.rawText).toBe('');
    });
  });

  // =========================================================================
  // 5. Config Schema Validation & Presets
  // =========================================================================
  describe('Config Schema Validation & Presets', () => {
    it('validates default config successfully', () => {
      const def = getDefaultConfig();
      const res = validateConfig(def);
      expect(res.valid).toBe(true);
      expect(res.errors.length).toBe(0);
    });

    it('validates all 4 built-in presets', () => {
      const presetKeys = Object.keys(BUILTIN_PRESETS);
      expect(presetKeys).toEqual(['default', 'minimal', 'power-user', 'quota-tracker']);
      for (const p of presetKeys) {
        const presetDef = BUILTIN_PRESETS[p];
        expect(presetDef).toBeDefined();
        expect(presetDef?.widgets.length).toBeGreaterThan(0);
      }
    });

    it('catches invalid configuration structures and reports errors', () => {
      const invalidConfig = {
        version: '1', // should be number
        language: 'invalid_lang',
        separator: 'invalid_sep',
        widgets: 'not an array'
      };
      const res = validateConfig(invalidConfig);
      expect(res.valid).toBe(false);
      expect(res.errors.length).toBeGreaterThan(0);
    });
  });
});
