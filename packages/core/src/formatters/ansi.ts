/**
 * ansi.ts - TrueColor, 256/16-color ANSI formatting, styling and color level detection.
 * Zero external runtime dependencies.
 */

import { stripAnsi } from './cjk-width.js';

export type ColorLevel = 0 | 1 | 2 | 3; // 0: None, 1: 16 colors, 2: 256 colors, 3: TrueColor (24-bit)

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export type RGB = RgbColor;

export interface TextStyleOptions {
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  inverse?: boolean;
  color?: string;       // Hex (#RRGGBB) or named color
  bgColor?: string;     // Hex (#RRGGBB) or named color
  level?: ColorLevel;
}

// ANSI Escape Constants
export const RESET = '\x1b[0m';
export const BOLD = '\x1b[1m';
export const DIM = '\x1b[2m';
export const ITALIC = '\x1b[3m';
export const UNDERLINE = '\x1b[4m';
export const INVERSE = '\x1b[7m';

// Standard 16 ANSI Color Reference Table for RGB Distance Fallback
const ANSI_16_RGB: RgbColor[] = [
  { r: 0, g: 0, b: 0 },         // 0: Black
  { r: 128, g: 0, b: 0 },       // 1: Red
  { r: 0, g: 128, b: 0 },       // 2: Green
  { r: 128, g: 128, b: 0 },     // 3: Yellow
  { r: 0, g: 0, b: 128 },       // 4: Blue
  { r: 128, g: 0, b: 128 },     // 5: Magenta
  { r: 0, g: 128, b: 128 },     // 6: Cyan
  { r: 192, g: 192, b: 192 },   // 7: White
  { r: 128, g: 128, b: 128 },   // 8: Bright Black (Gray)
  { r: 255, g: 0, b: 0 },       // 9: Bright Red
  { r: 0, g: 255, b: 0 },       // 10: Bright Green
  { r: 255, g: 255, b: 0 },     // 11: Bright Yellow
  { r: 0, g: 0, b: 255 },       // 12: Bright Blue
  { r: 255, g: 0, b: 255 },     // 13: Bright Magenta
  { r: 0, g: 255, b: 255 },     // 14: Bright Cyan
  { r: 255, g: 255, b: 255 }    // 15: Bright White
];

/**
 * Parses a hex color string (#RGB or #RRGGBB) into RGB components.
 */
export function hexToRgb(hex: string): RgbColor | null {
  if (!hex || typeof hex !== 'string') return null;
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean.split('').map(c => c + c).join('');
  }
  if (clean.length !== 6) return null;
  const num = parseInt(clean, 16);
  if (isNaN(num)) return null;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

/**
 * Converts RGB components to a 24-bit TrueColor ANSI escape sequence.
 */
export function rgbToAnsi24(r: number, g: number, b: number, isBackground = false): string {
  const code = isBackground ? 48 : 38;
  return `\x1b[${code};2;${r};${g};${b}m`;
}

/**
 * Converts a hex color to a 24-bit TrueColor ANSI foreground escape sequence.
 */
export function hexToAnsiFg(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '';
  return rgbToAnsi24(rgb.r, rgb.g, rgb.b, false);
}

/**
 * Converts a hex color to a 24-bit TrueColor ANSI background escape sequence.
 */
export function hexToAnsiBg(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '';
  return rgbToAnsi24(rgb.r, rgb.g, rgb.b, true);
}

/**
 * Converts RGB components to an 8-bit (256 color) ANSI color index.
 */
export function rgbToAnsi256(r: number, g: number, b: number): number {
  // Grayscale ramp check
  if (r === g && g === b) {
    if (r < 8) return 16;
    if (r > 248) return 231;
    return Math.round(((r - 8) / 247) * 23) + 232;
  }
  // 6x6x6 color cube
  const rIndex = Math.round((r / 255) * 5);
  const gIndex = Math.round((g / 255) * 5);
  const bIndex = Math.round((b / 255) * 5);
  return 16 + 36 * rIndex + 6 * gIndex + bIndex;
}

/**
 * Converts RGB components to a 4-bit (16 color) ANSI SGR escape parameter.
 */
export function rgbToAnsi16(r: number, g: number, b: number, isBackground = false): number {
  let minDistance = Infinity;
  let closestIndex = 7;

  for (let i = 0; i < ANSI_16_RGB.length; i++) {
    const c = ANSI_16_RGB[i];
    if (!c) continue;
    const dist = Math.pow(r - c.r, 2) + Math.pow(g - c.g, 2) + Math.pow(b - c.b, 2);
    if (dist < minDistance) {
      minDistance = dist;
      closestIndex = i;
    }
  }

  if (closestIndex < 8) {
    return (isBackground ? 40 : 30) + closestIndex;
  } else {
    return (isBackground ? 100 : 90) + (closestIndex - 8);
  }
}

/**
 * Detects the terminal color capability level.
 */
export function detectColorLevel(env: Record<string, string | undefined> = process.env): ColorLevel {
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== '') return 0;
  if (env.FORCE_COLOR === '0') return 0;
  if (env.FORCE_COLOR === '1') return 1;
  if (env.FORCE_COLOR === '2') return 2;
  if (env.FORCE_COLOR === '3') return 3;

  const colorTerm = (env.COLORTERM || '').toLowerCase();
  if (colorTerm === 'truecolor' || colorTerm === '24bit') return 3;

  const term = (env.TERM || '').toLowerCase();
  if (term.includes('256color') || term.includes('alacritty') || term.includes('kitty') || term.includes('wezterm')) {
    return 3;
  }
  if (term.includes('color') || term.includes('ansi') || term.includes('xterm')) {
    return 2;
  }
  return 3; // Default modern terminal assumption
}

/**
 * Generates an ANSI color code for a given hex color based on the detected or requested color level.
 */
export function getAnsiColor(hex: string, isBackground = false, level?: ColorLevel): string {
  const targetLevel = level !== undefined ? level : detectColorLevel();
  if (targetLevel === 0) return '';
  const rgb = hexToRgb(hex);
  if (!rgb) return '';

  if (targetLevel === 3) {
    return rgbToAnsi24(rgb.r, rgb.g, rgb.b, isBackground);
  }
  if (targetLevel === 2) {
    const index = rgbToAnsi256(rgb.r, rgb.g, rgb.b);
    const code = isBackground ? 48 : 38;
    return `\x1b[${code};5;${index}m`;
  }
  // Level 1: 16 colors
  const ansi16Code = rgbToAnsi16(rgb.r, rgb.g, rgb.b, isBackground);
  return `\x1b[${ansi16Code}m`;
}

/**
 * Wraps text in ANSI foreground color.
 */
export function color(hex: string, text: string, level?: ColorLevel): string {
  const code = getAnsiColor(hex, false, level);
  if (!code) return text;
  return `${code}${text}${RESET}`;
}

/**
 * Wraps text in ANSI background color.
 */
export function bgColor(hex: string, text: string, level?: ColorLevel): string {
  const code = getAnsiColor(hex, true, level);
  if (!code) return text;
  return `${code}${text}${RESET}`;
}

/**
 * Formats text with given font styles and colors.
 */
export function style(text: string, options: TextStyleOptions): string {
  const level = options.level !== undefined ? options.level : detectColorLevel();
  if (level === 0) return stripAnsi(text);

  let prefix = '';
  if (options.bold) prefix += BOLD;
  if (options.dim) prefix += DIM;
  if (options.italic) prefix += ITALIC;
  if (options.underline) prefix += UNDERLINE;
  if (options.inverse) prefix += INVERSE;

  if (options.color) {
    prefix += getAnsiColor(options.color, false, level);
  }
  if (options.bgColor) {
    prefix += getAnsiColor(options.bgColor, true, level);
  }

  if (!prefix) return text;
  return `${prefix}${text}${RESET}`;
}
