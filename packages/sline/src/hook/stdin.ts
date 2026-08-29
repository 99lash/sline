import fs from 'node:fs';
import type { AgenticSessionMeta } from '@sline/core';

export interface ReadStdinOptions {
  timeoutMs?: number;
}

/**
 * Strips UTF-8 BOM if present at the start of a string.
 */
export function stripBom(str: string): string {
  if (!str) return '';
  return str.replace(/^(\uFEFF)+/, '');
}

/**
 * Parses raw JSON string or Buffer into AgenticSessionMeta safely.
 */
export function parseStdinJson(raw: string | Buffer | null | undefined): AgenticSessionMeta {
  if (!raw) return {};
  const str = typeof raw === 'string' ? raw : raw.toString('utf8');
  const clean = stripBom(str.trim());
  if (!clean) return {};

  try {
    const parsed = JSON.parse(clean);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Asynchronously reads process.stdin with a safety timeout.
 */
export async function readStdinAsync(options: ReadStdinOptions = {}): Promise<AgenticSessionMeta> {
  const timeoutMs = options.timeoutMs !== undefined ? options.timeoutMs : 50;

  if (process.stdin.isTTY || timeoutMs === 0) {
    return {};
  }

  return new Promise((resolve) => {
    let raw = '';
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      process.stdin.removeListener('data', onData);
      process.stdin.removeListener('end', onEnd);
      process.stdin.removeListener('error', onError);
      resolve(parseStdinJson(raw));
    };

    const timer = setTimeout(finish, timeoutMs);

    const onData = (chunk: Buffer | string) => {
      raw += chunk.toString();
    };

    const onEnd = () => {
      finish();
    };

    const onError = () => {
      finish();
    };

    process.stdin.setEncoding('utf8');
    process.stdin.on('data', onData);
    process.stdin.on('end', onEnd);
    process.stdin.on('error', onError);

    // In case stream has already ended
    if (process.stdin.readableEnded) {
      finish();
    }
  });
}

/**
 * Synchronously reads stdin with fallback.
 *
 * **Note:** The `timeoutMs` parameter only short-circuits when set to `0`
 * (returns immediately with empty result). It does NOT enforce a real timeout
 * — the read will block until EOF on fd 0. For time-bounded reads, use
 * `readStdinAsync()` instead.
 */
export function readStdinSync(timeoutMs: number = 50): AgenticSessionMeta {
  if (process.stdin.isTTY || timeoutMs === 0) {
    return {};
  }

  try {
    const chunks: Buffer[] = [];
    const buffer = Buffer.alloc(65536);
    let bytesRead = 0;

    try {
      while (true) {
        bytesRead = fs.readSync(0, buffer, 0, buffer.length, null);
        if (bytesRead <= 0) break;
        chunks.push(Buffer.from(buffer.subarray(0, bytesRead)));
        if (bytesRead < buffer.length) break;
      }
    } catch {
      // End of stream or non-blocking read
    }

    if (chunks.length === 0) return {};
    const total = Buffer.concat(chunks).toString('utf8');
    return parseStdinJson(total);
  } catch {
    return {};
  }
}
