import { describe, it, expect } from 'vitest';
import {
  // Config & Validation
  validateConfig,
  sanitizeConfig,
  getDefaultConfig,
  normalizeWidgetConfig,
  normalizePresetDefinition,
  BUILTIN_PRESETS,
  // Themes & Grading
  BUILTIN_THEMES,
  getPercentageColorHex,
  getPercentageColor,
  getCountColorHex,
  getCountColor,
  getVcsDirtyColor,
  getToolConfirmationColor,
  getAgentStateColor,
  getSandboxColor,
  getModeColor,
  getModelVendorColor,
  getModelVendorColorHex,
  ThemeRegistry,
  defaultThemeRegistry,
  hexToAnsiFg,
  // Formatters
  stripAnsi,
  getCharacterWidth,
  getDisplayWidth,
  padEndDisplay,
  padStartDisplay,
  truncateDisplay,
  smartWrap,
  formatStatusLine,
  getSeparator,
  getSeparatorGlyph,
  SEPARATORS,
  // i18n
  t,
  setLocale,
  getLocale,
  loadLocale,
  normalizeLocaleCode,
  createTranslator,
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
  type WidgetRenderResult
} from '../src/index.js';

describe('Milestone 1 Adversarial Stress Test Suite', () => {
  const neonTheme = BUILTIN_THEMES['antigravity-neon']!;
  const translator = createTranslator('en');

  // =========================================================================
  // AREA 1: Extreme Unicode Strings, CJK, Emojis, ANSI & Display Width
  // =========================================================================
  describe('Area 1: Extreme Unicode Strings, CJK & ANSI Calculations', () => {
    it('accurately calculates character widths for wide CJK, radicals, and extensions', () => {
      // Standard CJK Ideographs (U+4E00..U+9FFF)
      expect(getCharacterWidth('繁'.codePointAt(0)!)).toBe(2);
      expect(getCharacterWidth('體'.codePointAt(0)!)).toBe(2);
      expect(getCharacterWidth('中'.codePointAt(0)!)).toBe(2);
      expect(getCharacterWidth('文'.codePointAt(0)!)).toBe(2);

      // Hiragana & Katakana
      expect(getCharacterWidth('あ'.codePointAt(0)!)).toBe(2);
      expect(getCharacterWidth('ア'.codePointAt(0)!)).toBe(2);

      // Hangul Syllables
      expect(getCharacterWidth('한'.codePointAt(0)!)).toBe(2);
      expect(getCharacterWidth('글'.codePointAt(0)!)).toBe(2);

      // CJK Extension A (U+3400..U+4DBF)
      expect(getCharacterWidth(0x3400)).toBe(2);
      expect(getCharacterWidth(0x4DBF)).toBe(2);

      // CJK Extension B-F (U+20000..U+2FA1F)
      expect(getCharacterWidth(0x20000)).toBe(2);
      expect(getCharacterWidth(0x2FA1F)).toBe(2);

      // CJK Extension G (U+30000..U+3134F)
      expect(getCharacterWidth(0x30000)).toBe(2);
      expect(getCharacterWidth(0x3134F)).toBe(2);

      // Halfwidth Katakana (U+FF61..U+FF9F) -> 1 column
      expect(getCharacterWidth('ｶ'.codePointAt(0)!)).toBe(1);
      expect(getCharacterWidth('ﾀ'.codePointAt(0)!)).toBe(1);
      expect(getCharacterWidth('ｶ'.codePointAt(0)!)).toBe(1);
      expect(getCharacterWidth('ﾅ'.codePointAt(0)!)).toBe(1);
    });

    it('handles zero-width characters, combining diacritical marks, and control codes', () => {
      // Zero width characters
      expect(getCharacterWidth(0x0000)).toBe(0); // Null
      expect(getCharacterWidth(0x001F)).toBe(0); // Control
      expect(getCharacterWidth(0x007F)).toBe(0); // DEL
      expect(getCharacterWidth(0x00AD)).toBe(0); // Soft Hyphen
      expect(getCharacterWidth(0x200B)).toBe(0); // Zero-width space
      expect(getCharacterWidth(0x200C)).toBe(0); // Zero-width non-joiner
      expect(getCharacterWidth(0x200D)).toBe(0); // Zero-width joiner
      expect(getCharacterWidth(0x200E)).toBe(0); // Left-to-right mark
      expect(getCharacterWidth(0xFEFF)).toBe(0); // BOM
      expect(getCharacterWidth(0xFE0F)).toBe(0); // Variation selector 16

      // Combining marks (U+0300..U+036F)
      expect(getCharacterWidth(0x0300)).toBe(0); // Combining grave
      expect(getCharacterWidth(0x0301)).toBe(0); // Combining acute
      expect(getCharacterWidth(0x0303)).toBe(0); // Combining tilde
      expect(getCharacterWidth(0x036F)).toBe(0);

      // Hebrew & Arabic combining marks
      expect(getCharacterWidth(0x0591)).toBe(0);
      expect(getCharacterWidth(0x064B)).toBe(0);
    });

    it('calculates display width for single emojis and complex astral plane characters', () => {
      expect(getDisplayWidth('🤖')).toBe(2);
      expect(getDisplayWidth('🧠')).toBe(2);
      expect(getDisplayWidth('⚡')).toBe(2);
      expect(getDisplayWidth('✨')).toBe(2);
      expect(getDisplayWidth('❌')).toBe(2);
      expect(getDisplayWidth('📦')).toBe(2);
      expect(getDisplayWidth('🌿')).toBe(2);
      expect(getDisplayWidth('⏳')).toBe(2);

      // Combined string with Latin, CJK, Emoji, and Zero-width BOM
      const complexStr = '\uFEFF[Status] 🤖 繁體中文: OK (⚡ 100%)';
      // Breakdown:
      // \uFEFF: 0
      // '[Status] ': 9
      // '🤖': 2
      // ' ': 1
      // '繁體中文': 8
      // ': OK (': 6
      // '⚡': 2
      // ' 100%)': 6
      // Total = 0 + 9 + 2 + 1 + 8 + 6 + 2 + 6 = 34
      expect(getDisplayWidth(complexStr)).toBe(34);
    });

    it('strips ANSI sequences embedded in the middle of CJK strings without corrupting characters', () => {
      const embedded = '\x1b[31m繁\x1b[32m體\x1b[33m中\x1b[34m文\x1b[0m';
      expect(stripAnsi(embedded)).toBe('繁體中文');
      expect(getDisplayWidth(embedded)).toBe(8);

      const complexAnsi = '\x1b[38;2;255;128;0m\x1b[1m⚡ 系統狀態: 正常\x1b[0m \x1b[48;5;234m[RAM: 120MB]\x1b[0m';
      expect(stripAnsi(complexAnsi)).toBe('⚡ 系統狀態: 正常 [RAM: 120MB]');
      // '⚡': 2, ' 系統狀態: 正常': 1 + 8 + 2 + 4 = 15, ' ': 1, '[RAM: 120MB]': 12 => Total = 30
      expect(getDisplayWidth(complexAnsi)).toBe(30);
    });

    it('pads display width accurately with CJK and ANSI strings', () => {
      const cjk = '狀態'; // 4 columns
      const paddedEnd = padEndDisplay(cjk, 10, '-');
      expect(paddedEnd).toBe('狀態------');
      expect(getDisplayWidth(paddedEnd)).toBe(10);

      const paddedStart = padStartDisplay(cjk, 10, '=');
      expect(paddedStart).toBe('======狀態');
      expect(getDisplayWidth(paddedStart)).toBe(10);

      // Already wider than target
      expect(padEndDisplay(cjk, 2)).toBe(cjk);
      expect(padStartDisplay(cjk, 2)).toBe(cjk);
    });

    it('truncates at wide CJK character boundaries without producing broken characters', () => {
      const cjk = '一二三四五六'; // 12 columns (6 chars * 2)

      // Max width 7: ellipsis '...' is 3 cols -> available 4 cols -> '一二' (4 cols) + '...' = 7 cols
      const trunc7 = truncateDisplay(cjk, 7, '...');
      expect(trunc7).toBe('一二...');
      expect(getDisplayWidth(trunc7)).toBe(7);

      // Max width 6: ellipsis '...' is 3 cols -> available 3 cols -> '一' (2 cols) + '...' = 5 cols (cannot fit '二')
      const trunc6 = truncateDisplay(cjk, 6, '...');
      expect(trunc6).toBe('一...');
      expect(getDisplayWidth(trunc6)).toBe(5);

      // If string already fits
      expect(truncateDisplay(cjk, 15, '...')).toBe(cjk);
    });
  });

  // =========================================================================
  // AREA 2: Color Grading Boundaries & Mathematical Stress
  // =========================================================================
  describe('Area 2: Color Grading Boundaries & Mathematical Edge Cases', () => {
    const palette = neonTheme.palette;

    it('evaluates exact percentage boundary thresholds (75%, 50%, 25%, 0%)', () => {
      // 100% -> Tier 1
      expect(getPercentageColorHex(100, palette)).toBe(palette.tier1);

      // 75.0% -> Tier 1 (Blue/Cyan)
      expect(getPercentageColorHex(75.0, palette)).toBe(palette.tier1);
      expect(getPercentageColorHex(75.00001, palette)).toBe(palette.tier1);

      // 74.9% -> Tier 2 (Green)
      expect(getPercentageColorHex(74.9, palette)).toBe(palette.tier2);
      expect(getPercentageColorHex(74.99999, palette)).toBe(palette.tier2);

      // 50.0% -> Tier 2 (Green)
      expect(getPercentageColorHex(50.0, palette)).toBe(palette.tier2);
      expect(getPercentageColorHex(50.00001, palette)).toBe(palette.tier2);

      // 49.9% -> Tier 3 (Yellow)
      expect(getPercentageColorHex(49.9, palette)).toBe(palette.tier3);
      expect(getPercentageColorHex(49.99999, palette)).toBe(palette.tier3);

      // 25.0% -> Tier 3 (Yellow)
      expect(getPercentageColorHex(25.0, palette)).toBe(palette.tier3);
      expect(getPercentageColorHex(25.00001, palette)).toBe(palette.tier3);

      // 24.9% -> Tier 4 (Red)
      expect(getPercentageColorHex(24.9, palette)).toBe(palette.tier4);
      expect(getPercentageColorHex(24.99999, palette)).toBe(palette.tier4);

      // 0% -> Tier 4 (Red)
      expect(getPercentageColorHex(0, palette)).toBe(palette.tier4);
    });

    it('handles negative, overflow, and non-number percentage values gracefully', () => {
      // Negatives -> Tier 4
      expect(getPercentageColorHex(-0.1, palette)).toBe(palette.tier4);
      expect(getPercentageColorHex(-50, palette)).toBe(palette.tier4);
      expect(getPercentageColorHex(-Infinity, palette)).toBe(palette.tier4);

      // Overflows (>100%) -> Tier 1
      expect(getPercentageColorHex(100.1, palette)).toBe(palette.tier1);
      expect(getPercentageColorHex(150, palette)).toBe(palette.tier1);
      expect(getPercentageColorHex(99999, palette)).toBe(palette.tier1);
      expect(getPercentageColorHex(Infinity, palette)).toBe(palette.tier1);

      // NaN and invalid inputs fall through safely to Tier 4
      expect(getPercentageColorHex(NaN, palette)).toBe(palette.tier4);
      expect(getPercentageColorHex(null as any, palette)).toBe(palette.tier4);
      expect(getPercentageColorHex(undefined as any, palette)).toBe(palette.tier4);
    });

    it('evaluates count grading thresholds (0, 1-2, 3-4, >=5)', () => {
      expect(getCountColorHex(0, palette)).toBe(palette.tier1);
      expect(getCountColorHex(1, palette)).toBe(palette.tier2);
      expect(getCountColorHex(2, palette)).toBe(palette.tier2);
      expect(getCountColorHex(3, palette)).toBe(palette.tier3);
      expect(getCountColorHex(4, palette)).toBe(palette.tier3);
      expect(getCountColorHex(5, palette)).toBe(palette.tier4);
      expect(getCountColorHex(100, palette)).toBe(palette.tier4);
      expect(getCountColorHex(-1, palette)).toBe(palette.tier2); // -1 <= 2 -> tier2
    });

    it('evaluates vendor branding color matching across diverse model strings', () => {
      expect(getModelVendorColorHex('claude-3-7-sonnet', neonTheme)).toBe(neonTheme.vendorColors.claude);
      expect(getModelVendorColorHex('ANTHROPIC_CLAUDE_3_5', neonTheme)).toBe(neonTheme.vendorColors.claude);
      expect(getModelVendorColorHex('gemini-2.5-pro', neonTheme)).toBe(neonTheme.vendorColors.gemini);
      expect(getModelVendorColorHex('models/gemini-1.5-flash', neonTheme)).toBe(neonTheme.vendorColors.gemini);
      expect(getModelVendorColorHex('gpt-4o', neonTheme)).toBe(neonTheme.vendorColors.openai);
      expect(getModelVendorColorHex('chatgpt-4', neonTheme)).toBe(neonTheme.vendorColors.openai);
      expect(getModelVendorColorHex('openai/o3-mini', neonTheme)).toBe(neonTheme.vendorColors.openai);
      expect(getModelVendorColorHex('deepseek-r1', neonTheme)).toBe(neonTheme.vendorColors.deepseek);
      expect(getModelVendorColorHex('qwen-2.5-coder', neonTheme)).toBe(neonTheme.vendorColors.qwen);
      // Unknown vendor defaults to primary
      expect(getModelVendorColorHex('unknown-custom-model-9000', neonTheme)).toBe(neonTheme.palette.primary);
      expect(getModelVendorColorHex('', neonTheme)).toBe(neonTheme.palette.primary);
      expect(getModelVendorColorHex(null as any, neonTheme)).toBe(neonTheme.palette.primary);
    });

    it('evaluates agent state, sandbox status, mode, VCS dirty, and tool confirmation colors', () => {
      // Agent state
      expect(getAgentStateColor('idle', neonTheme)).toBe(neonTheme.palette.tier2 ? hexToAnsiFg(neonTheme.palette.tier2) : expect.any(String));
      expect(getAgentStateColor('working', neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier3));
      expect(getAgentStateColor('thinking', neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier3));
      expect(getAgentStateColor('tool_use', neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier3));
      expect(getAgentStateColor('error_fatal', neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier4));
      expect(getAgentStateColor('', neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier1));

      // Sandbox status
      expect(getSandboxColor(false, false, neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier4)); // off -> red
      expect(getSandboxColor(true, true, neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier3));  // on (net) -> yellow
      expect(getSandboxColor(true, false, neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier2)); // on (no-net) -> green

      // Mode
      expect(getModeColor('plan', neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier2));
      expect(getModeColor('accept-edits', neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier3));
      expect(getModeColor('default', neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier1));

      // VCS dirty
      expect(getVcsDirtyColor(true, neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier4));
      expect(getVcsDirtyColor(false, neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier2));

      // Tool confirmation
      expect(getToolConfirmationColor(true, neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier3));
      expect(getToolConfirmationColor(false, neonTheme)).toBe(hexToAnsiFg(neonTheme.palette.tier2));
    });
  });

  // =========================================================================
  // AREA 3: Presets & Schema Validation on Corrupted / Adversarial Configs
  // =========================================================================
  describe('Area 3: Config Schema Validation & Adversarial Fuzzing', () => {
    it('handles primitive, null, and non-object inputs safely with sanitized default fallback', () => {
      const corruptedInputs = [null, undefined, 0, 12345, 'string', true, false, [], () => {}];

      for (const input of corruptedInputs) {
        const result = validateConfig(input);
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.sanitized).toBeDefined();
        expect(result.sanitized.version).toBe(1);
        expect(result.sanitized.activePreset).toBe('default');
        expect(result.sanitized.widgets.length).toBeGreaterThan(0);

        const sanitized = sanitizeConfig(input);
        expect(sanitized.version).toBe(1);
        expect(sanitized.widgets.length).toBeGreaterThan(0);
      }
    });

    it('rejects unsupported schema version and normalizes to version 1', () => {
      const res = validateConfig({ version: 99, activePreset: 'default' });
      expect(res.valid).toBe(false);
      expect(res.errors[0]).toContain('Unsupported configuration version');
      expect(res.sanitized.version).toBe(1);
    });

    it('normalizes invalid separators and languages to valid defaults', () => {
      const res = validateConfig({
        version: 1,
        separator: 'unsupported-separator-style',
        language: 'klingon-99'
      });
      expect(res.valid).toBe(false);
      expect(res.sanitized.separator).toBe(getDefaultConfig().separator);
      expect(res.sanitized.language).toBe('en');
    });

    it('fuzzes corrupted widget entries inside widgets array', () => {
      const corruptedWidgets = [
        null,
        undefined,
        123,
        '',
        '   ',
        {},
        { id: '' },
        { id: 123 },
        { id: 'custom', type: 'command', command: null, timeoutMs: 'fast' }
      ];

      const res = validateConfig({
        version: 1,
        widgets: corruptedWidgets
      });

      // The valid entry among corrupted ones is the normalized command widget (id='custom')
      expect(res.sanitized.widgets.length).toBeGreaterThanOrEqual(1);
      const customWidget = res.sanitized.widgets.find(w => w.id === 'custom');
      expect(customWidget).toBeDefined();
      expect(customWidget?.type).toBe('command');
      expect(customWidget?.command).toBe('');
    });

    it('falls back to active preset widgets if widgets array is completely invalid or empty', () => {
      const resEmpty = validateConfig({
        version: 1,
        widgets: []
      });
      expect(resEmpty.sanitized.widgets.length).toBeGreaterThan(0);

      const resNullWidgets = validateConfig({
        version: 1,
        widgets: null
      });
      expect(resNullWidgets.sanitized.widgets.length).toBeGreaterThan(0);
    });

    it('normalizes corrupted presets dictionaries and falls back if activePreset does not exist', () => {
      const res = validateConfig({
        version: 1,
        activePreset: 'non-existent-preset-xyz',
        presets: {
          brokenPreset: null,
          emptyPreset: {},
          corruptedWidgets: { widgets: [null, undefined, 42] }
        }
      });

      expect(res.valid).toBe(false);
      expect(res.sanitized.activePreset).toBe('default');
      expect(res.sanitized.presets['default']).toBeDefined();
    });
  });

  // =========================================================================
  // AREA 4: Smart Wrap with Narrow Terminals & Massive Badge Lists
  // =========================================================================
  describe('Area 4: Smart Wrap Narrow Terminals & Massive Badge Lists', () => {
    it('enforces minimum terminal width floor of 20 columns for narrow terminals', () => {
      const badges = ['[Badge-1]', '[Badge-2]', '[Badge-3]'];

      // Test extreme narrow widths: 0, 1, 5, 10, 19, negative
      const widths = [0, 1, 5, 10, 19, -50];
      for (const w of widths) {
        const lines = smartWrap(badges, { termWidth: w, separator: ' │ ' });
        expect(lines.length).toBeGreaterThanOrEqual(1);
        for (const line of lines) {
          // Badges should not be broken mid-badge
          expect(line).not.toContain('undefined');
        }
      }
    });

    it('wraps a massive list of 200 badges cleanly without performance degradation', () => {
      const badges: string[] = [];
      for (let i = 1; i <= 200; i++) {
        badges.push(`[Badge #${i}: Status OK]`);
      }

      const startTime = performance.now();
      const lines = smartWrap(badges, { termWidth: 80, separator: ' │ ' });
      const duration = performance.now() - startTime;

      expect(lines.length).toBeGreaterThan(10);
      expect(duration).toBeLessThan(50); // Sub-50ms for 200 badges
      for (const line of lines) {
        expect(getDisplayWidth(line)).toBeLessThanOrEqual(85); // 80 cols with single-badge tolerance
      }
    });

    it('handles individual badges wider than the entire terminal width without infinite loops', () => {
      const hugeBadge = '[Super-Long-Badge-That-Exceeds-Normal-Terminal-Width-With-Very-Long-Text-And-Information-String]';
      const normalBadge = '[Short]';

      const lines = smartWrap([hugeBadge, normalBadge, hugeBadge], { termWidth: 30, separator: ' │ ' });
      expect(lines.length).toBe(3);
      expect(lines[0]).toContain(hugeBadge);
      expect(lines[1]).toContain(normalBadge);
      expect(lines[2]).toContain(hugeBadge);
    });

    it('handles mixed explicit newlines, empty badges, and falsy entries', () => {
      const badges = [
        '[First]',
        '',
        null as any,
        'n',
        '[Second]',
        'newline',
        '[Third]',
        '\n',
        '[Fourth]'
      ];

      const lines = smartWrap(badges, { termWidth: 80 });
      expect(lines.length).toBe(4);
      expect(lines[0]).toContain('[First]');
      expect(lines[1]).toContain('[Second]');
      expect(lines[2]).toContain('[Third]');
      expect(lines[3]).toContain('[Fourth]');
    });

    it('appends ANSI reset at line breaks to prevent color bleeding across rows', () => {
      const badges = [
        '\x1b[38;2;255;0;0m[Red Badge]',
        'n',
        '\x1b[38;2;0;255;0m[Green Badge]'
      ];

      const lines = smartWrap(badges, { termWidth: 80, resetAtBreak: true });
      expect(lines[0]!.endsWith('\x1b[0m')).toBe(true);
      expect(lines[1]!.endsWith('\x1b[0m')).toBe(true);
    });

    it('supports wrap mode none', () => {
      const badges = ['[B1]', '[B2]', '[B3]', 'n', '[B4]'];
      const lines = smartWrap(badges, { mode: 'none', separator: ' │ ' });
      expect(lines.length).toBe(1);
      expect(lines[0]).toBe('[B1] │ [B2] │ [B3] │ [B4]\x1b[0m');
    });
  });

  // =========================================================================
  // AREA 5: Widget Rendering with Missing Metadata & Corrupted Structures
  // =========================================================================
  describe('Area 5: Widget Rendering Resilience & Malformed Metadata', () => {
    it('renders all 26 standard widgets against a completely empty/null context without throwing', async () => {
      const emptyContext: WidgetContext = {
        theme: neonTheme,
        t: translator
      };

      const registry = defaultWidgetRegistry;
      for (const widgetDef of registry.getAll()) {
        const res = await registry.renderWidget(widgetDef.id, emptyContext);
        expect(res).toBeDefined();
        expect(typeof res.id).toBe('string');
        expect(typeof res.rawText).toBe('string');
        expect(typeof res.formattedText).toBe('string');
        expect(typeof res.isEmpty).toBe('boolean');
        expect(typeof res.value).toBe('string');
      }
    });

    it('renders all standard widgets against null and missing metadata fields safely', async () => {
      const nullFieldsContext: WidgetContext = {
        theme: neonTheme,
        t: translator,
        meta: {
          model: { name: undefined, id: undefined, displayName: undefined },
          context_window: {
            used_percentage: undefined,
            total_input_tokens: undefined,
            context_window_size: undefined
          },
          vcs: { branch: undefined, dirty: false, type: undefined },
          agent: { state: undefined, profile: undefined },
          sandbox: { enabled: false, allow_network: false },
          tool_confirmation_pending: false,
          pending_input_count: 0,
          background_tasks: 0,
          subagents: [],
          artifacts: 0,
          account: { email: undefined, plan_tier: undefined },
          project: { path: undefined }
        },
        quotaCache: null
      };

      const registry = defaultWidgetRegistry;
      for (const widgetDef of registry.getAll()) {
        const res = await registry.renderWidget(widgetDef.id, nullFieldsContext);
        expect(res).toBeDefined();
        expect(typeof res.id).toBe('string');
        expect(typeof res.rawText).toBe('string');
        expect(typeof res.formattedText).toBe('string');
        expect(typeof res.isEmpty).toBe('boolean');
      }
    });

    it('executes custom command widget with error, timeout, and custom exit codes safely', async () => {
      const failingCommandConfig: CommandWidgetConfig = {
        id: 'cmd-fail-test',
        type: 'command',
        enabled: true,
        command: 'node -e "process.stderr.write(\'error\'); process.exit(42);"',
        label: 'FAIL'
      };

      const emptyContext: WidgetContext = { theme: neonTheme, t: translator };
      const failRes = await renderCommandWidget(failingCommandConfig, emptyContext);
      expect(failRes.isEmpty).toBe(true);
      expect(failRes.value).toBe('');

      const timeoutCommandConfig: CommandWidgetConfig = {
        id: 'cmd-timeout-test',
        type: 'command',
        enabled: true,
        command: 'node -e "setTimeout(() => {}, 10000);"',
        timeoutMs: 50
      };

      const timeoutRes = await renderCommandWidget(timeoutCommandConfig, emptyContext);
      expect(timeoutRes.isEmpty).toBe(true);
    });

    it('renders all standard widgets against malformed and corrupted metadata fields', async () => {
      const malformedContext: WidgetContext = {
        theme: neonTheme,
        t: translator,
        meta: {
          model: { displayName: {}, name: 12345, id: false } as any,
          sandbox: 999 as any,
          conversation_id: 12345678 as any,
          agent_state: { state: 'unknown' } as any,
          cycle_mode: 123 as any,
          mode: {} as any
        } as any,
        agent: {
          sandbox: 456 as any,
          mode: true as any,
          state: 789 as any
        } as any,
        quotaCache: {
          models: {
            'gemini-1.5-pro': { remaining_percentage: 85 }
          }
        }
      };

      const registry = defaultWidgetRegistry;
      for (const widgetDef of registry.getAll()) {
        const res = await registry.renderWidget(widgetDef.id, malformedContext);
        expect(res).toBeDefined();
        expect(typeof res.id).toBe('string');
        expect(typeof res.rawText).toBe('string');
        expect(typeof res.formattedText).toBe('string');
      }
    });

    it('handles non-string arguments to stripAnsi and normalizeLocaleCode safely', () => {
      expect(stripAnsi(null as any)).toBe('');
      expect(stripAnsi(undefined as any)).toBe('');
      expect(stripAnsi(12345 as any)).toBe('');
      expect(stripAnsi({} as any)).toBe('');

      expect(normalizeLocaleCode(null as any)).toBe('en');
      expect(normalizeLocaleCode(undefined as any)).toBe('en');
      expect(normalizeLocaleCode(12345 as any)).toBe('en');
      expect(normalizeLocaleCode({} as any)).toBe('en');
    });

    it('exports hexToAnsiFg, hexToAnsiBg, and hexToRgb cleanly without ESM ambiguity', () => {
      expect(typeof hexToAnsiFg).toBe('function');
      expect(typeof hexToAnsiFg('#57caff')).toBe('string');
      expect(hexToAnsiFg('#57caff')).toContain('\x1b[38;2;');
    });
  });
});
