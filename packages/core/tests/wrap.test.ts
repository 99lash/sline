import { describe, it, expect } from 'vitest';
import { smartWrap, formatStatusLine } from '../src/formatters/wrap.js';
import { getDisplayWidth } from '../src/formatters/cjk-width.js';

describe('wrap formatter', () => {
  it('keeps short statusline on a single line', () => {
    const items = ['[ Model: Claude ]', '[ Quota: 90% ]'];
    const lines = smartWrap(items, { termWidth: 80 });
    expect(lines.length).toBe(1);
    expect(lines[0]).toContain('[ Model: Claude ] │ [ Quota: 90% ]');
  });

  it('wraps badges without breaking individual badge contents', () => {
    const items = [
      '[ 🤖 Model: Claude 3.7 Sonnet ]',
      '[ 📊 Quota: 86% (2h 15m) ]',
      '[ 🌿 branch: feat/statusline-wrapping-engine ]',
      '[ 🧠 RAM: 142MB ]'
    ];
    const lines = smartWrap(items, { termWidth: 50, separator: ' │ ' });
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(line.length).toBeGreaterThan(0);
    }
  });

  it('supports explicit newline items (n / newline / \\n)', () => {
    const items = ['[ Item 1 ]', 'n', '[ Item 2 ]', 'newline', '[ Item 3 ]'];
    const lines = smartWrap(items, { termWidth: 80 });
    expect(lines.length).toBe(3);
    expect(lines[0]).toContain('[ Item 1 ]');
    expect(lines[1]).toContain('[ Item 2 ]');
    expect(lines[2]).toContain('[ Item 3 ]');
  });

  it('resets ANSI styles at line breaks to prevent color bleed', () => {
    const items = ['\x1b[31mRed Badge\x1b[0m', 'n', '\x1b[32mGreen Badge\x1b[0m'];
    const lines = smartWrap(items, { termWidth: 80, resetAtBreak: true });
    expect(lines[0]!.endsWith('\x1b[0m')).toBe(true);
    expect(lines[1]!.endsWith('\x1b[0m')).toBe(true);
  });

  it('handles wrap mode none', () => {
    const items = ['[ Item 1 ]', '[ Item 2 ]'];
    const lines = smartWrap(items, { mode: 'none', separator: ' │ ' });
    expect(lines.length).toBe(1);
    expect(lines[0]).toContain('[ Item 1 ] │ [ Item 2 ]');
  });

  it('formats statusline string with newline separation', () => {
    const badges = ['Badge 1', 'n', 'Badge 2'];
    const result = formatStatusLine(badges);
    expect(result).toContain('Badge 1');
    expect(result).toContain('\n');
    expect(result).toContain('Badge 2');
  });

  it('expands line width to match termWidth when spread is true', () => {
    const items = ['[ Model: Claude ]', '[ Quota: 90% ]'];
    const termWidth = 60;
    const lines = smartWrap(items, { termWidth, spread: true });
    expect(lines.length).toBe(1);
    expect(getDisplayWidth(lines[0]!)).toBe(termWidth);
    expect(lines[0]).toContain('[ Model: Claude ]');
    expect(lines[0]).toContain('[ Quota: 90% ]');
  });

  it('spreads multiline wrapped badges to fill termWidth on lines with 2+ badges', () => {
    const items = [
      '[ 🤖 Model: Claude 3.7 Sonnet ]',
      '[ 📊 Quota: 86% ]',
      '[ 🌿 branch: main ]',
      '[ 🧠 RAM: 142MB ]'
    ];
    const termWidth = 50;
    const lines = smartWrap(items, { termWidth, spread: true, separator: ' │ ' });
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      if (line.includes('│')) {
        expect(getDisplayWidth(line)).toBe(termWidth);
      }
    }
  });

  it('preserves ANSI codes when spreading badges', () => {
    const items = ['\x1b[32m[ Green Badge ]\x1b[0m', '\x1b[34m[ Blue Badge ]\x1b[0m'];
    const termWidth = 50;
    const lines = smartWrap(items, { termWidth, spread: true });
    expect(lines.length).toBe(1);
    expect(getDisplayWidth(lines[0]!)).toBe(termWidth);
    expect(lines[0]).toContain('\x1b[32m[ Green Badge ]\x1b[0m');
    expect(lines[0]).toContain('\x1b[34m[ Blue Badge ]\x1b[0m');
  });
});
