/**
 * wrap.ts - Smart multiline statusline wrapping
 * Wraps badges neatly without splitting badges mid-word or corrupting ANSI styling.
 * Zero external runtime dependencies.
 */

import { getDisplayWidth } from './cjk-width.js';
import { RESET } from './ansi.js';
import type { WrapMode } from '../types/config.js';

export type { WrapMode };

export interface WrapOptions {
  termWidth?: number;
  separator?: string;
  mode?: WrapMode;
  indent?: string;
  resetAtBreak?: boolean;
  spread?: boolean;
}

/**
 * Formats a single line of badges, optionally spreading them across separators to fill targetWidth.
 */
function formatLineBadges(
  badges: string[],
  separator: string,
  targetWidth: number,
  spread: boolean
): string {
  if (badges.length === 0) return '';
  if (badges.length === 1) return badges[0]!;

  const normalLine = badges.join(separator);
  if (!spread) {
    return normalLine;
  }

  const visualWidth = getDisplayWidth(normalLine);
  const remainingSpaces = targetWidth - visualWidth;
  if (remainingSpaces <= 0) {
    return normalLine;
  }

  const gaps = badges.length - 1;
  const baseExtra = Math.floor(remainingSpaces / gaps);
  const remainder = remainingSpaces % gaps;

  let result = '';
  for (let i = 0; i < badges.length; i++) {
    if (i > 0) {
      const extra = baseExtra + (i - 1 < remainder ? 1 : 0);
      const leftPad = Math.floor(extra / 2);
      const rightPad = extra - leftPad;
      result += ' '.repeat(leftPad) + separator + ' '.repeat(rightPad);
    }
    result += badges[i];
  }
  return result;
}

/**
 * Wraps an array of statusline badges into multiple terminal lines.
 * Guarantees that individual badges are not truncated mid-element.
 */
export function smartWrap(items: string[], options: WrapOptions = {}): string[] {
  const termWidth = Math.max(20, options.termWidth || 80);
  const separator = options.separator !== undefined ? options.separator : ' │ ';
  const mode = options.mode || 'smart-wrap';
  const indent = options.indent || '';
  const resetAtBreak = options.resetAtBreak !== false;
  const spread = options.spread ?? false;
  const targetWidth = indent ? Math.max(1, termWidth - getDisplayWidth(indent)) : termWidth;

  if (mode === 'none') {
    const validItems = items.filter(item => item && item !== 'n' && item !== 'newline' && item !== '\n');
    if (validItems.length === 0) return [''];
    const formatted = formatLineBadges(validItems, separator, targetWidth, spread);
    const line = formatted ? (resetAtBreak ? formatted + RESET : formatted) : '';
    return [indent && line ? indent + line : line];
  }

  const lines: string[] = [];
  let currentBadges: string[] = [];
  let currentLine = '';

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item) continue;

    // Explicit hard line break
    if (item === 'n' || item === 'newline' || item === '\n') {
      if (currentBadges.length > 0) {
        const formatted = formatLineBadges(currentBadges, separator, targetWidth, spread);
        lines.push(resetAtBreak ? formatted + RESET : formatted);
        currentBadges = [];
        currentLine = '';
      } else {
        lines.push('');
      }
      continue;
    }

    if (currentBadges.length === 0) {
      currentBadges.push(item);
      currentLine = item;
    } else {
      const candidate = `${currentLine}${separator}${item}`;
      const candidateWidth = getDisplayWidth(candidate);

      if (candidateWidth > targetWidth) {
        // Line full: flush current line and start new one
        const formatted = formatLineBadges(currentBadges, separator, targetWidth, spread);
        lines.push(resetAtBreak ? formatted + RESET : formatted);
        currentBadges = [item];
        currentLine = item;
      } else {
        currentBadges.push(item);
        currentLine = candidate;
      }
    }
  }

  if (currentBadges.length > 0) {
    const formatted = formatLineBadges(currentBadges, separator, targetWidth, spread);
    lines.push(resetAtBreak ? formatted + RESET : formatted);
  }

  if (indent) {
    return lines.map(line => (line ? indent + line : line));
  }

  return lines;
}

/**
 * Formats badges into a ready-to-print statusline string.
 */
export function formatStatusLine(
  badges: string[],
  options: WrapOptions = {}
): string {
  const lines = smartWrap(badges, options);
  return lines.join('\n');
}
