import { describe, it, expect } from 'vitest';
import {
  hexToRgb,
  rgbToAnsi24,
  rgbToAnsi256,
  rgbToAnsi16,
  detectColorLevel,
  getAnsiColor,
  color,
  bgColor,
  style,
  hexToAnsiFg,
  hexToAnsiBg,
  RESET,
  BOLD,
  DIM,
  ITALIC,
  UNDERLINE,
  INVERSE
} from '../src/formatters/ansi.js';

describe('ansi formatter', () => {
  it('parses valid 3-digit and 6-digit hex colors', () => {
    expect(hexToRgb('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb('#57caff')).toEqual({ r: 87, g: 202, b: 255 });
    expect(hexToRgb('57caff')).toEqual({ r: 87, g: 202, b: 255 });
    expect(hexToRgb('#000')).toEqual({ r: 0, g: 0, b: 0 });
    expect(hexToRgb('invalid')).toBeNull();
    expect(hexToRgb('')).toBeNull();
  });

  it('generates 24-bit TrueColor sequences', () => {
    expect(rgbToAnsi24(87, 202, 255)).toBe('\x1b[38;2;87;202;255m');
    expect(rgbToAnsi24(87, 202, 255, true)).toBe('\x1b[48;2;87;202;255m');
    expect(hexToAnsiFg('#57caff')).toBe('\x1b[38;2;87;202;255m');
    expect(hexToAnsiBg('#57caff')).toBe('\x1b[48;2;87;202;255m');
  });

  it('converts RGB to 256-color palette indices', () => {
    expect(rgbToAnsi256(0, 0, 0)).toBe(16);
    expect(rgbToAnsi256(255, 255, 255)).toBe(231);
    expect(rgbToAnsi256(128, 128, 128)).toBeGreaterThanOrEqual(232);
    expect(rgbToAnsi256(255, 0, 0)).toBe(196);
  });

  it('converts RGB to 16-color ANSI parameters', () => {
    expect(rgbToAnsi16(255, 0, 0)).toBe(91); // Bright red
    expect(rgbToAnsi16(0, 0, 0)).toBe(30);   // Black
    expect(rgbToAnsi16(0, 0, 0, true)).toBe(40); // Black BG
  });

  it('detects color level based on environment variables', () => {
    expect(detectColorLevel({ NO_COLOR: '1' })).toBe(0);
    expect(detectColorLevel({ FORCE_COLOR: '0' })).toBe(0);
    expect(detectColorLevel({ FORCE_COLOR: '1' })).toBe(1);
    expect(detectColorLevel({ FORCE_COLOR: '2' })).toBe(2);
    expect(detectColorLevel({ FORCE_COLOR: '3' })).toBe(3);
    expect(detectColorLevel({ COLORTERM: 'truecolor' })).toBe(3);
    expect(detectColorLevel({ COLORTERM: '24bit' })).toBe(3);
    expect(detectColorLevel({ TERM: 'xterm-256color' })).toBe(3);
    expect(detectColorLevel({ TERM: 'ansi' })).toBe(2);
  });

  it('applies text coloring and styling correctly', () => {
    const colored = color('#57caff', 'Hello', 3);
    expect(colored).toBe('\x1b[38;2;87;202;255mHello\x1b[0m');

    const bgColored = bgColor('#1e1e2e', 'Background', 3);
    expect(bgColored).toBe('\x1b[48;2;30;30;46mBackground\x1b[0m');

    const styled = style('Hello World', {
      bold: true,
      dim: true,
      italic: true,
      underline: true,
      inverse: true,
      color: '#57caff',
      bgColor: '#1e1e2e',
      level: 3
    });

    expect(styled).toContain(BOLD);
    expect(styled).toContain(DIM);
    expect(styled).toContain(ITALIC);
    expect(styled).toContain(UNDERLINE);
    expect(styled).toContain(INVERSE);
    expect(styled).toContain('\x1b[38;2;87;202;255m');
    expect(styled).toContain('\x1b[48;2;30;30;46m');
    expect(styled).toContain(RESET);
  });
});
