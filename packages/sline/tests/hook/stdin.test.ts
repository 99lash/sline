import { describe, it, expect } from 'vitest';
import { stripBom, parseStdinJson, readStdinAsync, readStdinSync } from '../../src/hook/stdin.js';

describe('Hook Runtime: stdin parser', () => {
  describe('stripBom', () => {
    it('strips UTF-8 BOM from string', () => {
      const withBom = '\uFEFF{"hello":"world"}';
      expect(stripBom(withBom)).toBe('{"hello":"world"}');
    });

    it('strips multiple consecutive BOMs', () => {
      const multiBom = '\uFEFF\uFEFF{"hello":"world"}';
      expect(stripBom(multiBom)).toBe('{"hello":"world"}');
    });

    it('returns clean string unmodified', () => {
      expect(stripBom('{"clean": true}')).toBe('{"clean": true}');
    });

    it('handles empty string gracefully', () => {
      expect(stripBom('')).toBe('');
    });
  });

  describe('parseStdinJson', () => {
    it('parses valid JSON string into object', () => {
      const payload = { model: { id: 'gemini-3.5', display_name: 'Gemini 3.5 Flash' }, version: '1.0.0' };
      const parsed = parseStdinJson(JSON.stringify(payload));
      expect(parsed).toEqual(payload);
    });

    it('parses Buffer payload', () => {
      const buf = Buffer.from(JSON.stringify({ conversation_id: 'conv-123' }), 'utf8');
      const parsed = parseStdinJson(buf);
      expect(parsed.conversation_id).toBe('conv-123');
    });

    it('strips BOM from JSON buffer and string', () => {
      const withBom = '\uFEFF{"key":"value"}';
      const parsed = parseStdinJson(withBom);
      expect(parsed).toEqual({ key: 'value' });
    });

    it('returns empty object for empty or whitespace string', () => {
      expect(parseStdinJson('')).toEqual({});
      expect(parseStdinJson('   \n\t  ')).toEqual({});
      expect(parseStdinJson(null)).toEqual({});
      expect(parseStdinJson(undefined)).toEqual({});
    });

    it('returns empty object for malformed JSON string', () => {
      expect(parseStdinJson('{ broken json')).toEqual({});
      expect(parseStdinJson('Not JSON at all')).toEqual({});
      expect(parseStdinJson('\x00\xFF\xFEgarbage')).toEqual({});
    });

    it('returns empty object if JSON parses to array or primitive', () => {
      expect(parseStdinJson('[1, 2, 3]')).toEqual({});
      expect(parseStdinJson('"just a string"')).toEqual({});
      expect(parseStdinJson('12345')).toEqual({});
      expect(parseStdinJson('true')).toEqual({});
    });

    it('handles massive payloads (>200KB) without stack overflow', () => {
      const items = [];
      for (let i = 0; i < 10000; i++) {
        items.push({ id: `item_${i}`, status: 'running' });
      }
      const massivePayload = { subagents: items, project: { path: '/tmp/test' } };
      const jsonStr = JSON.stringify(massivePayload);
      expect(jsonStr.length).toBeGreaterThan(200000);

      const parsed = parseStdinJson(jsonStr);
      expect(Array.isArray(parsed.subagents)).toBe(true);
      expect(parsed.subagents?.length).toBe(10000);
    });
  });

  describe('readStdinAsync and readStdinSync', () => {
    it('readStdinAsync returns empty object when timeout is 0', async () => {
      const res = await readStdinAsync({ timeoutMs: 0 });
      expect(res).toEqual({});
    });

    it('readStdinSync returns empty object when timeout is 0', () => {
      const res = readStdinSync(0);
      expect(res).toEqual({});
    });
  });
});
