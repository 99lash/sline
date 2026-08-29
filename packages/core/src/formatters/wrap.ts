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

  if (mode === 'none') {
    const singleLine = items
      .filter(item => item && item !== 'n' && item !== 'newline' && item !== '\n')
      .join(separator);
    return [singleLine ? singleLine + RESET : ''];
  }

  const lines: string[] = [];
  let currentLine = '';

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item) continue;

    // Explicit hard line break
    if (item === 'n' || item === 'newline' || item === '\n') {
      if (currentLine !== '') {
        lines.push(resetAtBreak ? currentLine + RESET : currentLine);
        currentLine = '';
      } else {
        lines.push('');
      }
      continue;
    }

    if (currentLine === '') {
      currentLine = item;
    } else {
      const candidate = `${currentLine}${separator}${item}`;
      const candidateWidth = getDisplayWidth(candidate);

      if (candidateWidth > termWidth) {
        // Line full: flush current line and start new one
        lines.push(resetAtBreak ? currentLine + RESET : currentLine);
        currentLine = item;
      } else {
        currentLine = candidate;
      }
    }
  }

  if (currentLine !== '') {
    lines.push(resetAtBreak ? currentLine + RESET : currentLine);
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
  options: { separator?: string; termWidth?: number; mode?: WrapMode } = {}
): string {
  const lines = smartWrap(badges, options);
  return lines.join('\n');
}
