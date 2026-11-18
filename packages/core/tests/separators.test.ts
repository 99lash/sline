import { describe, it, expect } from 'vitest';
import { SEPARATORS, getSeparator, SEPARATOR_GLYPHS, getSeparatorGlyph } from '../src/formatters/separators.js';

describe('streamlined separators catalog', () => {
  it('contains retained modern separators and new additions', () => {
    expect(SEPARATORS.pipe).toBeDefined();
    expect(SEPARATORS.bullet).toBeDefined();
    expect(SEPARATORS.slash).toBeDefined();
    expect(SEPARATORS.dot).toBeDefined();
    expect(SEPARATORS.none).toBeDefined();
  });

  it('has removed noisy separators: slant, round, arrow, ascii', () => {
    expect((SEPARATORS as any).slant).toBeUndefined();
    expect((SEPARATORS as any).round).toBeUndefined();
    expect((SEPARATORS as any).arrow).toBeUndefined();
    expect((SEPARATORS as any).ascii).toBeUndefined();
  });

  it('falls back unknown or deprecated separators to pipe', () => {
    const sep = getSeparator('slant' as any);
    expect(sep.name).toBe('pipe');
    const glyph = getSeparatorGlyph('round' as any);
    expect(glyph).toBe(SEPARATOR_GLYPHS.pipe);
  });

  it('correctly formats slash and dot dividers', () => {
    expect(SEPARATORS.slash.left).toBe(' / ');
    expect(SEPARATORS.dot.left).toBe(' · ');
  });
});
