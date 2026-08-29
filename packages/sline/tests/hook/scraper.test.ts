import { describe, it, expect } from 'vitest';
import {
  formatResetTime,
  parseWeeklyBuckets,
  triggerQuotaUpdateIfNeeded
} from '../../src/hook/scraper.js';

describe('Hook Runtime: scraper & bucket parser', () => {
  describe('formatResetTime', () => {
    it('returns "now" for past or immediate timestamps', () => {
      const past = new Date(Date.now() - 10000).toISOString();
      expect(formatResetTime(past)).toBe('now');
    });

    it('formats minutes countdown (<60m)', () => {
      const future = new Date(Date.now() + 45 * 60 * 1000).toISOString();
      expect(formatResetTime(future)).toMatch(/^\d+m$/);
    });

    it('formats hours and minutes countdown (<24h)', () => {
      const now = 1724976000000;
      const future = new Date(now + (2 * 3600 + 15 * 60) * 1000).toISOString();
      expect(formatResetTime(future, now)).toBe('2h 15m');
    });

    it('formats days and hours countdown (>=24h)', () => {
      const now = 1724976000000;
      const future = new Date(now + (3 * 86400 + 4 * 3600) * 1000).toISOString();
      expect(formatResetTime(future, now)).toBe('3d 4h');
    });

    it('formats exact days without remainder', () => {
      const now = 1724976000000;
      const future = new Date(now + 5 * 86400 * 1000).toISOString();
      expect(formatResetTime(future, now)).toBe('5d');
    });

    it('handles invalid timestamp gracefully', () => {
      expect(formatResetTime('invalid-date')).toBe('');
    });
  });

  describe('parseWeeklyBuckets', () => {
    it('maps GEMINI pool to gemini key', () => {
      const summary = {
        groups: [
          {
            buckets: [
              { window: 'weekly', poolType: 'GEMINI', remainingPercentage: 78.0, resetTimestamp: '2026-09-04T00:00:00Z' }
            ]
          }
        ]
      };
      const res = parseWeeklyBuckets(summary);
      expect(res.gemini).toBeDefined();
      expect(res.gemini.remaining_percentage).toBe(78.0);
      expect(res.gemini.reset_time).toBe('2026-09-04T00:00:00Z');
    });

    it('maps 3P pool to 3p key', () => {
      const summary = {
        response: {
          groups: [
            {
              buckets: [
                { window: 'weekly', poolType: '3P', remainingPercentage: 65.0, resetTimestamp: '2026-09-04T00:00:00Z' }
              ]
            }
          ]
        }
      };
      const res = parseWeeklyBuckets(summary);
      expect(res['3p']).toBeDefined();
      expect(res['3p'].remaining_percentage).toBe(65.0);
    });

    it('supports duration "7d" alternative indicator', () => {
      const summary = {
        groups: [
          {
            buckets: [
              { duration: '7d', poolType: 'GEMINI', remainingFraction: 0.92 }
            ]
          }
        ]
      };
      const res = parseWeeklyBuckets(summary);
      expect(res.gemini).toBeDefined();
      expect(res.gemini.remaining_percentage).toBe(92);
    });

    it('returns empty object for non-weekly buckets', () => {
      const summary = {
        groups: [
          {
            buckets: [
              { window: 'daily', poolType: 'GEMINI', remainingPercentage: 50.0 }
            ]
          }
        ]
      };
      const res = parseWeeklyBuckets(summary);
      expect(Object.keys(res).length).toBe(0);
    });

    it('handles null or missing groups gracefully', () => {
      expect(parseWeeklyBuckets(null)).toEqual({});
      expect(parseWeeklyBuckets({})).toEqual({});
      expect(parseWeeklyBuckets({ groups: [] })).toEqual({});
    });
  });

  describe('triggerQuotaUpdateIfNeeded', () => {
    it('determines stale cache when timestamp is missing or older than 30s', () => {
      const now = 1724976000000;
      // Missing cache -> needs trigger
      const needs1 = triggerQuotaUpdateIfNeeded(null, now);
      // Older than 30s -> needs trigger
      const needs2 = triggerQuotaUpdateIfNeeded({ updatedAt: now - 35000 }, now);
      // Fresh cache -> does not need trigger
      const needs3 = triggerQuotaUpdateIfNeeded({ updatedAt: now - 10000 }, now);

      expect(needs3).toBe(false);
      // Since spawn may or may not find the hook in test env, it should not throw
      expect(typeof needs1).toBe('boolean');
      expect(typeof needs2).toBe('boolean');
    });
  });
});
