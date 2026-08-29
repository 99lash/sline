/**
 * cjk-width.ts - East Asian character width & visual string measurement
 * Provides accurate visual width calculation for terminal rendering.
 * Zero external runtime dependencies.
 */

// Regular expression to strip ANSI escape codes (SGR, CSI, OSC)
const ANSI_REGEX = /[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><~]|\x1b\][^\x07\x1b]*(\x07|\x1b\\)/g;

/**
 * Strips all ANSI escape sequences from a string.
 */
export function stripAnsi(str: string): string {
  if (typeof str !== 'string' || !str) return '';
  return str.replace(ANSI_REGEX, '');
}

/**
 * Calculates the visual terminal column width of a single Unicode code point.
 * Follows Unicode Standard Annex #11 (East Asian Width).
 */
export function getCharacterWidth(codePoint: number): number {
  if (codePoint === 0) return 0;

  // Control characters & null
  if (codePoint < 0x20 || (codePoint >= 0x7F && codePoint < 0xA0)) {
    return 0;
  }

  // Zero-width & combining characters
  if (
    codePoint === 0x00AD || // Soft hyphen
    (codePoint >= 0x0300 && codePoint <= 0x036F) || // Combining Diacritical Marks
    (codePoint >= 0x0483 && codePoint <= 0x0489) || // Cyrillic Combining
    (codePoint >= 0x0591 && codePoint <= 0x05BD) || // Hebrew points
    codePoint === 0x05BF ||
    (codePoint >= 0x05C1 && codePoint <= 0x05C2) ||
    (codePoint >= 0x05C4 && codePoint <= 0x05C5) ||
    codePoint === 0x05C7 ||
    (codePoint >= 0x0610 && codePoint <= 0x061A) || // Arabic points
    (codePoint >= 0x064B && codePoint <= 0x065F) ||
    codePoint === 0x0670 ||
    (codePoint >= 0x06D6 && codePoint <= 0x06DC) ||
    (codePoint >= 0x06DF && codePoint <= 0x06E4) ||
    (codePoint >= 0x06E7 && codePoint <= 0x06E8) ||
    (codePoint >= 0x06EA && codePoint <= 0x06ED) ||
    (codePoint >= 0x200B && codePoint <= 0x200F) || // Zero-width spaces & marks
    (codePoint >= 0x2028 && codePoint <= 0x202E) || // Separators & overrides
    (codePoint >= 0x2060 && codePoint <= 0x206F) || // Invisible operators
    (codePoint >= 0xFE00 && codePoint <= 0xFE0F) || // Variation Selectors
    codePoint === 0xFEFF ||                         // Byte Order Mark
    (codePoint >= 0xE0100 && codePoint <= 0xE01EF)  // Variation Selectors Supplement
  ) {
    return 0;
  }

  // Halfwidth Katakana & Halfwidth Hangul
  if (
    (codePoint >= 0xFF61 && codePoint <= 0xFF9F) ||
    (codePoint >= 0xFFA0 && codePoint <= 0xFFDC) ||
    (codePoint >= 0xFFE8 && codePoint <= 0xFFEE)
  ) {
    return 1;
  }

  // Wide / Fullwidth CJK & Emojis (2 columns)
  if (
    (codePoint >= 0x1100 && codePoint <= 0x115F) || // Hangul Jamo
    (codePoint >= 0x2E80 && codePoint <= 0x2FDF) || // CJK Radicals
    (codePoint >= 0x2FF0 && codePoint <= 0x2FFF) || // Ideographic Description
    (codePoint >= 0x3000 && codePoint <= 0x303F) || // CJK Symbols and Punctuation
    (codePoint >= 0x3040 && codePoint <= 0x309F) || // Hiragana
    (codePoint >= 0x30A0 && codePoint <= 0x30FF) || // Katakana
    (codePoint >= 0x3100 && codePoint <= 0x312F) || // Bopomofo
    (codePoint >= 0x3130 && codePoint <= 0x318F) || // Hangul Compatibility Jamo
    (codePoint >= 0x3190 && codePoint <= 0x31BF) || // Kanbun / Bopomofo Extended
    (codePoint >= 0x31C0 && codePoint <= 0x31EF) || // CJK Strokes
    (codePoint >= 0x31F0 && codePoint <= 0x31FF) || // Katakana Phonetic Extensions
    (codePoint >= 0x3200 && codePoint <= 0x32FF) || // Enclosed CJK Letters
    (codePoint >= 0x3300 && codePoint <= 0x33FF) || // CJK Compatibility
    (codePoint >= 0x3400 && codePoint <= 0x4DBF) || // CJK Unified Ideographs Ext A
    (codePoint >= 0x4E00 && codePoint <= 0x9FFF) || // CJK Unified Ideographs
    (codePoint >= 0xA000 && codePoint <= 0xA4CF) || // Yi Syllables & Radicals
    (codePoint >= 0xAC00 && codePoint <= 0xD7AF) || // Hangul Syllables
    (codePoint >= 0xF900 && codePoint <= 0xFAFF) || // CJK Compatibility Ideographs
    (codePoint >= 0xFE10 && codePoint <= 0xFE1F) || // Vertical Forms
    (codePoint >= 0xFE30 && codePoint <= 0xFE4F) || // CJK Compatibility Forms
    (codePoint >= 0xFE50 && codePoint <= 0xFE6F) || // Small Form Variants
    (codePoint >= 0xFF01 && codePoint <= 0xFF60) || // Fullwidth ASCII Variants
    (codePoint >= 0xFFE0 && codePoint <= 0xFFE6) || // Fullwidth Symbol Variants
    (codePoint >= 0x231A && codePoint <= 0x231B) || // Watch, Hourglass
    (codePoint >= 0x23E9 && codePoint <= 0x23F3) || // Fast-forward, Clock, Hourglass (⏳)
    (codePoint >= 0x23F8 && codePoint <= 0x23FA) || // Media control
    (codePoint >= 0x25A0 && codePoint <= 0x27BF) || // Geometric shapes, dingbats, symbols (⚡, ✨, ❌, etc.)
    (codePoint >= 0x2B00 && codePoint <= 0x2BFF) || // Misc symbols and arrows
    (codePoint >= 0x1F000 && codePoint <= 0x1FAFF) || // Astral plane pictographs, emojis (🤖, 🌿, 🧠, 📦, etc.)
    (codePoint >= 0x20000 && codePoint <= 0x2FA1F) || // CJK Extensions B-F
    (codePoint >= 0x30000 && codePoint <= 0x3134F)    // CJK Extension G
  ) {
    return 2;
  }

  // Default standard ASCII / Latin character
  return 1;
}

/**
 * Calculates the total visual column width of a string in terminal cells.
 * Automatically strips ANSI escape sequences.
 */
export function getDisplayWidth(str: string): number {
  if (!str) return 0;
  const plain = stripAnsi(str);
  let width = 0;
  for (const char of plain) {
    const codePoint = char.codePointAt(0);
    if (codePoint !== undefined) {
      width += getCharacterWidth(codePoint);
    }
  }
  return width;
}

/**
 * Pads a string on the right to target display width.
 */
export function padEndDisplay(str: string, targetWidth: number, padChar = ' '): string {
  const currentWidth = getDisplayWidth(str);
  if (currentWidth >= targetWidth) return str;
  const padWidth = getDisplayWidth(padChar) || 1;
  const repeatCount = Math.max(0, Math.floor((targetWidth - currentWidth) / padWidth));
  return str + padChar.repeat(repeatCount);
}

/**
 * Pads a string on the left to target display width.
 */
export function padStartDisplay(str: string, targetWidth: number, padChar = ' '): string {
  const currentWidth = getDisplayWidth(str);
  if (currentWidth >= targetWidth) return str;
  const padWidth = getDisplayWidth(padChar) || 1;
  const repeatCount = Math.max(0, Math.floor((targetWidth - currentWidth) / padWidth));
  return padChar.repeat(repeatCount) + str;
}

/**
 * Truncates a string to fit within maxWidth columns, optionally appending an ellipsis.
 */
export function truncateDisplay(str: string, maxWidth: number, ellipsis = '...'): string {
  if (getDisplayWidth(str) <= maxWidth) return str;
  const ellipsisWidth = getDisplayWidth(ellipsis);
  const availableWidth = Math.max(0, maxWidth - ellipsisWidth);

  let currentWidth = 0;
  let result = '';
  for (const char of str) {
    const charWidth = getCharacterWidth(char.codePointAt(0) || 0);
    if (currentWidth + charWidth > availableWidth) break;
    result += char;
    currentWidth += charWidth;
  }
  return result + ellipsis;
}
