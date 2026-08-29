import type { SeparatorDefinition, SeparatorStyle } from '../types/theme.js';

export const SEPARATOR_GLYPHS: Record<SeparatorStyle, string> = {
  slant: '\uE0B0',   //  Powerline slant
  round: '\uE0B4',   //  Powerline rounded
  bullet: '\u2022',  // • Bullet
  pipe: '\u2502',    // │ Thin vertical pipe
  arrow: '\u25B6',   // ▶ Triangle arrow
  ascii: '--',       // Standard ASCII fallback
  none: ' '          // Simple space
};

export const SEPARATORS: Record<SeparatorStyle, SeparatorDefinition> = {
  slant: {
    name: 'slant',
    displayName: 'Powerline Slanted ()',
    symbol: '\uE0B0',
    left: '\uE0B0',
    right: '\uE0B2',
    leftThin: '\uE0B1',
    rightThin: '\uE0B3',
  },
  round: {
    name: 'round',
    displayName: 'Powerline Rounded ()',
    symbol: '\uE0B4',
    left: '\uE0B4',
    right: '\uE0B6',
    leftThin: '\uE0B5',
    rightThin: '\uE0B7',
  },
  bullet: {
    name: 'bullet',
    displayName: 'Bullet (•)',
    symbol: '\u2022',
    left: ' • ',
    right: ' • ',
  },
  pipe: {
    name: 'pipe',
    displayName: 'Vertical Pipe (│)',
    symbol: '\u2502',
    left: ' │ ',
    right: ' │ ',
  },
  arrow: {
    name: 'arrow',
    displayName: 'Triangle Arrow (▶)',
    symbol: '\u25B6',
    left: ' ▶ ',
    right: ' ◀ ',
  },
  ascii: {
    name: 'ascii',
    displayName: 'Plain ASCII (--)',
    symbol: '--',
    left: ' -- ',
    right: ' -- ',
  },
  none: {
    name: 'none',
    displayName: 'None (Space)',
    symbol: ' ',
    left: ' ',
    right: ' ',
  }
};

export function getSeparatorGlyph(type?: SeparatorStyle | string): string {
  if (type && type in SEPARATOR_GLYPHS) {
    return SEPARATOR_GLYPHS[type as SeparatorStyle];
  }
  return SEPARATOR_GLYPHS.pipe;
}

export function getSeparator(style?: SeparatorStyle | string): SeparatorDefinition {
  if (style && style in SEPARATORS) {
    return SEPARATORS[style as SeparatorStyle];
  }
  return SEPARATORS.pipe;
}
