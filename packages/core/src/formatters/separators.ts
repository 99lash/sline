import type { SeparatorDefinition, SeparatorStyle } from '../types/theme.js';

export const SEPARATOR_GLYPHS: Record<SeparatorStyle, string> = {
  pipe: '\u2502',    // │ Thin vertical pipe
  bullet: '\u2022',  // • Bullet
  slash: '/',        // / Forward slash
  dot: '\u00B7',     // · Middle dot
  none: ' '          // Simple space
};

export const SEPARATORS: Record<SeparatorStyle, SeparatorDefinition> = {
  pipe: {
    name: 'pipe',
    displayName: 'Vertical Pipe (│)',
    symbol: '\u2502',
    left: ' │ ',
    right: ' │ ',
  },
  bullet: {
    name: 'bullet',
    displayName: 'Bullet (•)',
    symbol: '\u2022',
    left: ' • ',
    right: ' • ',
  },
  slash: {
    name: 'slash',
    displayName: 'Slash (/)',
    symbol: '/',
    left: ' / ',
    right: ' / ',
  },
  dot: {
    name: 'dot',
    displayName: 'Middle Dot (·)',
    symbol: '\u00B7',
    left: ' · ',
    right: ' · ',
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
  if (type && Object.hasOwn(SEPARATOR_GLYPHS, type)) {
    return SEPARATOR_GLYPHS[type as SeparatorStyle];
  }
  return SEPARATOR_GLYPHS.pipe;
}

export function getSeparator(style?: SeparatorStyle | string): SeparatorDefinition {
  if (style && Object.hasOwn(SEPARATORS, style)) {
    return SEPARATORS[style as SeparatorStyle];
  }
  return SEPARATORS.pipe;
}
