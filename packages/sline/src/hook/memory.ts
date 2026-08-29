import { execSync } from 'node:child_process';

let memoryCache = { timestamp: 0, mb: 0 };
export const MEMORY_CACHE_TTL_MS = 2000;

/**
 * Clears in-memory memory RSS cache.
 */
export function clearMemoryCache(): void {
  memoryCache = { timestamp: 0, mb: 0 };
}

/**
 * Parses Linux/Unix `ps -o rss=` output in kilobytes and converts to megabytes.
 */
export function parseRssKb(raw: string): number {
  if (!raw) return 0;
  const kb = parseInt(raw.trim(), 10);
  if (isNaN(kb) || kb <= 0) return 0;
  return Math.round(kb / 1024);
}

/**
 * Formats memory consumption into human-readable string (MB or GB).
 */
export function formatMemoryMb(mb: number): string {
  if (mb >= 1024) {
    return (mb / 1024).toFixed(1) + 'GB';
  }
  return `${mb}MB`;
}

/**
 * Retrieves RSS memory usage in megabytes of parent process (PPID) in <3ms.
 */
export function getCliMemoryMB(now: number = Date.now()): number {
  if (memoryCache.mb > 0 && (now - memoryCache.timestamp) < MEMORY_CACHE_TTL_MS) {
    return memoryCache.mb;
  }

  const ppid = process.ppid || process.pid;
  let memMb = 0;

  try {
    if (process.platform === 'win32') {
      try {
        const cmd = `powershell.exe -NoProfile -Command "Get-CimInstance Win32_Process -Filter 'ProcessId = ${ppid}' | ForEach-Object { if ($_.Name -like '*agy*') { $_ } else { Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $_.ParentProcessId) } } | ForEach-Object { if ($_.Name -like '*agy*') { $_.WorkingSetSize } }"`;
        const output = execSync(cmd, { encoding: 'utf8', windowsHide: true, timeout: 500, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
        const bytes = parseInt(output, 10);
        if (!isNaN(bytes) && bytes > 0) {
          memMb = Math.round(bytes / 1024 / 1024);
        }
      } catch {}
    } else {
      const output = execSync(`ps -o rss= -p ${ppid}`, { encoding: 'utf8', windowsHide: true, timeout: 500, stdio: ['ignore', 'pipe', 'ignore'] });
      memMb = parseRssKb(output);
    }
  } catch {}

  if (memMb <= 0) {
    try {
      memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    } catch {
      memMb = 128;
    }
  }

  memoryCache = { timestamp: now, mb: memMb };
  return memMb;
}
