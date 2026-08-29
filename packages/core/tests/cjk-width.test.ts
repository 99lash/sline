import { describe, it, expect } from 'vitest';
import {
  getDisplayWidth,
  stripAnsi,
  getCharacterWidth,
  padEndDisplay,
  padStartDisplay,
  truncateDisplay
} from '../src/formatters/cjk-width.js';

describe('cjk-width formatter', () => {
  it('measures ASCII characters as 1 column each', () => {
    expect(getDisplayWidth('hello')).toBe(5);
    expect(getDisplayWidth('1234567890')).toBe(10);
    expect(getDisplayWidth('')).toBe(0);
    expect(getDisplayWidth('   ')).toBe(3);
  });

  it('measures CJK characters as 2 columns each', () => {
    expect(getDisplayWidth('繁體中文')).toBe(8); // 4 * 2 = 8
    expect(getDisplayWidth('日本語')).toBe(6);     // 3 * 2 = 6
    expect(getDisplayWidth('한국어')).toBe(6);     // 3 * 2 = 6
  });

  it('measures mixed ASCII, CJK and spaces accurately', () => {
    expect(getDisplayWidth('Model: 模型 123')).toBe(15); // 'Model: ' (7) + '模型' (4) + ' 123' (4) = 15
    expect(getDisplayWidth('Git: main (乾淨)')).toBe(16); // 'Git: main (' (11) + '乾淨' (4) + ')' (1) = 16
  });

  it('measures astral plane and BMP emojis as 2 columns', () => {
    expect(getDisplayWidth('🤖')).toBe(2);
    expect(getDisplayWidth('🌿')).toBe(2);
    expect(getDisplayWidth('⏳')).toBe(2);
    expect(getDisplayWidth('🧠')).toBe(2);
    expect(getDisplayWidth('📦')).toBe(2);
  });

  it('handles zero-width characters (BOM, zero-width space, combining marks)', () => {
    expect(getDisplayWidth('\uFEFF')).toBe(0);
    expect(getDisplayWidth('\u200B')).toBe(0);
    expect(getDisplayWidth('A\uFEFFB')).toBe(2);
    expect(getCharacterWidth(0x00AD)).toBe(0); // Soft hyphen
    expect(getCharacterWidth(0x0300)).toBe(0); // Combining mark
  });

  it('strips ANSI sequences before computing width', () => {
    const ansiStr = '\x1b[38;2;87;202;255m\x1b[1mClaude 3.7 Sonnet\x1b[0m';
    expect(getDisplayWidth(ansiStr)).toBe(17);
    expect(stripAnsi(ansiStr)).toBe('Claude 3.7 Sonnet');
  });

  it('pads strings to target display width correctly with CJK', () => {
    const paddedEnd = padEndDisplay('測試', 8);
    expect(getDisplayWidth(paddedEnd)).toBe(8);
    expect(paddedEnd).toBe('測試    ');

    const paddedStart = padStartDisplay('測試', 8);
    expect(getDisplayWidth(paddedStart)).toBe(8);
    expect(paddedStart).toBe('    測試');
  });

  it('truncates strings by visual display width', () => {
    const truncated = truncateDisplay('繁體中文模型測試', 9, '...');
    expect(getDisplayWidth(truncated)).toBeLessThanOrEqual(9);
    expect(truncated.endsWith('...')).toBe(true);

    const noTrunc = truncateDisplay('abc', 10);
    expect(noTrunc).toBe('abc');
  });
});
