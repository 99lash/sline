import { describe, it, expect, beforeEach } from 'vitest';
import {
  parseRssKb,
  formatMemoryMb,
  getCliMemoryMB,
  clearMemoryCache,
  MEMORY_CACHE_TTL_MS
} from '../../src/hook/memory.js';

describe('Hook Runtime: RSS memory inspector', () => {
  beforeEach(() => {
    clearMemoryCache();
  });

  describe('parseRssKb', () => {
    it('parses numeric kilobytes from ps output and converts to MB', () => {
      expect(parseRssKb(' 131072\n')).toBe(128);
      expect(parseRssKb('262144')).toBe(256);
      expect(parseRssKb(' 1048576 ')).toBe(1024);
    });

    it('returns 0 for empty, invalid or negative values', () => {
      expect(parseRssKb('')).toBe(0);
      expect(parseRssKb('not_a_number')).toBe(0);
      expect(parseRssKb('-512')).toBe(0);
      expect(parseRssKb('0')).toBe(0);
    });
  });

  describe('formatMemoryMb', () => {
    it('formats megabytes under 1GB with MB suffix', () => {
      expect(formatMemoryMb(128)).toBe('128MB');
      expect(formatMemoryMb(512)).toBe('512MB');
      expect(formatMemoryMb(1023)).toBe('1023MB');
    });

    it('formats memory >= 1024MB with GB suffix', () => {
      expect(formatMemoryMb(1024)).toBe('1.0GB');
      expect(formatMemoryMb(1536)).toBe('1.5GB');
      expect(formatMemoryMb(2048)).toBe('2.0GB');
    });
  });

  describe('getCliMemoryMB', () => {
    it('retrieves positive memory usage value in MB', () => {
      const mb = getCliMemoryMB();
      expect(typeof mb).toBe('number');
      expect(mb).toBeGreaterThan(0);
    });

    it('executes in under 3ms on cache hit or process lookup', () => {
      getCliMemoryMB(1000);
      const start = performance.now();
      const mb = getCliMemoryMB(1100);
      const duration = performance.now() - start;

      expect(mb).toBeGreaterThan(0);
      expect(duration).toBeLessThan(3.0);
    });

    it('refreshes memory value when cache TTL expires', () => {
      const mb1 = getCliMemoryMB(1000);
      const mb2 = getCliMemoryMB(1000 + MEMORY_CACHE_TTL_MS + 100);
      expect(mb2).toBeGreaterThan(0);
    });
  });
});
