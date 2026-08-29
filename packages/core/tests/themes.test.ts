import { describe, it, expect } from 'vitest';
import {
  BUILTIN_THEMES,
  THEME_ANTIGRAVITY_NEON,
  THEME_CATPPUCCIN_MOCHA,
  THEME_TOKYO_NIGHT,
  THEME_NORD,
  THEME_MINIMAL,
  THEME_DRACULA,
  THEME_MATRIX,
  ThemeRegistry,
  defaultThemeRegistry,
  getPercentageColorHex,
  getPercentageColor,
  getCountColorHex,
  getCountColor,
  getVcsDirtyColor,
  getToolConfirmationColor,
  getAgentStateColor,
  getSandboxColor,
  getModeColor,
  getModelVendorColorHex,
  getModelVendorColor,
  getSeparator,
  getSeparatorGlyph,
  SEPARATORS
} from '../src/themes/index.js';

describe('themes and grading engine', () => {
  it('registers all 5 required built-in themes plus dracula and matrix', () => {
    expect(BUILTIN_THEMES['antigravity-neon']).toBeDefined();
    expect(BUILTIN_THEMES['catppuccin-mocha']).toBeDefined();
    expect(BUILTIN_THEMES['tokyo-night']).toBeDefined();
    expect(BUILTIN_THEMES['nord']).toBeDefined();
    expect(BUILTIN_THEMES['minimal']).toBeDefined();
    expect(BUILTIN_THEMES['dracula']).toBeDefined();
    expect(BUILTIN_THEMES['matrix']).toBeDefined();
  });

  it('ThemeRegistry registers, retrieves, and provides default fallbacks', () => {
    const registry = new ThemeRegistry();
    expect(registry.get('tokyo-night')?.displayName).toBe('Tokyo Night');
    expect(registry.getOrDefault('unknown-theme').name).toBe('antigravity-neon');
    expect(registry.getOrDefault('nord').name).toBe('nord');
    expect(registry.getAll().length).toBeGreaterThanOrEqual(5);

    const customTheme = {
      name: 'custom-solarized',
      displayName: 'Custom Solarized',
      palette: { ...THEME_MINIMAL.palette },
      vendorColors: { ...THEME_MINIMAL.vendorColors }
    };
    registry.register(customTheme);
    expect(registry.get('custom-solarized')).toBeDefined();
    expect(registry.unregister('custom-solarized')).toBe(true);
    expect(registry.get('custom-solarized')).toBeUndefined();
  });

  it('applies 4-tier percentage color grading correctly at boundaries', () => {
    const palette = THEME_ANTIGRAVITY_NEON.palette;

    // Tier 1: >= 75%
    expect(getPercentageColorHex(100, palette)).toBe(palette.tier1);
    expect(getPercentageColorHex(75, palette)).toBe(palette.tier1);

    // Tier 2: 74% - 50%
    expect(getPercentageColorHex(74.9, palette)).toBe(palette.tier2);
    expect(getPercentageColorHex(50, palette)).toBe(palette.tier2);

    // Tier 3: 49% - 25%
    expect(getPercentageColorHex(49.9, palette)).toBe(palette.tier3);
    expect(getPercentageColorHex(25, palette)).toBe(palette.tier3);

    // Tier 4: < 25%
    expect(getPercentageColorHex(24.9, palette)).toBe(palette.tier4);
    expect(getPercentageColorHex(0, palette)).toBe(palette.tier4);

    expect(getPercentageColor(90, THEME_ANTIGRAVITY_NEON)).toContain('38;2;');
  });

  it('applies count color grading correctly', () => {
    const palette = THEME_ANTIGRAVITY_NEON.palette;
    expect(getCountColorHex(0, palette)).toBe(palette.tier1);
    expect(getCountColorHex(1, palette)).toBe(palette.tier2);
    expect(getCountColorHex(2, palette)).toBe(palette.tier2);
    expect(getCountColorHex(3, palette)).toBe(palette.tier3);
    expect(getCountColorHex(4, palette)).toBe(palette.tier3);
    expect(getCountColorHex(5, palette)).toBe(palette.tier4);
    expect(getCountColorHex(10, palette)).toBe(palette.tier4);
  });

  it('grades status indicators (vcs dirty, tool confirm, sandbox, agent state, mode)', () => {
    const theme = THEME_ANTIGRAVITY_NEON;
    expect(getVcsDirtyColor(true, theme)).toContain('38;2;');
    expect(getVcsDirtyColor(false, theme)).toContain('38;2;');

    expect(getToolConfirmationColor(true, theme)).toContain('38;2;');
    expect(getToolConfirmationColor(false, theme)).toContain('38;2;');

    expect(getAgentStateColor('error', theme)).toContain('38;2;');
    expect(getAgentStateColor('thinking', theme)).toContain('38;2;');
    expect(getAgentStateColor('idle', theme)).toContain('38;2;');

    expect(getSandboxColor(false, false, theme)).toContain('38;2;');
    expect(getSandboxColor(true, true, theme)).toContain('38;2;');
    expect(getSandboxColor(true, false, theme)).toContain('38;2;');

    expect(getModeColor('plan', theme)).toContain('38;2;');
    expect(getModeColor('accept-edits', theme)).toContain('38;2;');
    expect(getModeColor('default', theme)).toContain('38;2;');
  });

  it('detects model vendor colors accurately', () => {
    const theme = THEME_ANTIGRAVITY_NEON;
    expect(getModelVendorColorHex('claude-3-7-sonnet', theme)).toBe(theme.vendorColors.claude);
    expect(getModelVendorColorHex('gemini-2.5-pro', theme)).toBe(theme.vendorColors.gemini);
    expect(getModelVendorColorHex('gpt-4o', theme)).toBe(theme.vendorColors.openai);
    expect(getModelVendorColorHex('chatgpt-4', theme)).toBe(theme.vendorColors.openai);
    expect(getModelVendorColorHex('other-model', theme)).toBe(theme.palette.primary);
  });

  it('retrieves separator glyphs and definitions', () => {
    expect(getSeparator('slant').symbol).toBe('\uE0B0');
    expect(getSeparator('round').symbol).toBe('\uE0B4');
    expect(getSeparator('bullet').symbol).toBe('\u2022');
    expect(getSeparator('pipe').symbol).toBe('\u2502');
    expect(getSeparator('arrow').symbol).toBe('\u25B6');
    expect(getSeparator('ascii').symbol).toBe('--');
    expect(getSeparator('unknown').symbol).toBe('\u2502');

    expect(getSeparatorGlyph('slant')).toBe('\uE0B0');
  });
});
