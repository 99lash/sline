import { execSync, spawn } from 'node:child_process';
import https from 'node:https';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { QuotaCacheData } from '@sline/core';
import { writeQuotaCache } from './cache.js';

export interface ServerCandidate {
  pid: number;
  csrf_token: string;
  score: number;
  kind: 'cli' | 'language_server';
}

/**
 * Formats ISO reset timestamp into countdown duration (e.g. "2h 15m").
 */
export function formatResetTime(resetTimeStr: string, now: number = Date.now()): string {
  try {
    const reset = new Date(resetTimeStr);
    if (isNaN(reset.getTime())) return '';
    const diffSeconds = Math.floor((reset.getTime() - now) / 1000);
    if (diffSeconds <= 0) return 'now';
    const minutes = Math.floor((diffSeconds + 59) / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      const remHours = hours % 24;
      return remHours ? `${days}d ${remHours}h` : `${days}d`;
    }
    return mins ? `${hours}h ${mins}m` : `${hours}h`;
  } catch {
    return '';
  }
}

/**
 * Scans process table for running Antigravity CLI and Language Server processes.
 */
export function findServerCandidates(): ServerCandidate[] {
  const candidates: ServerCandidate[] = [];
  try {
    if (process.platform === 'win32') {
      try {
        const psCmd = "powershell.exe -NoProfile -Command \"Get-CimInstance Win32_Process -Filter 'Name like ''%antigravity%'' or Name like ''%agy%'' or Name like ''%language_server%''' | Select-Object ProcessID, CommandLine | ConvertTo-Json -Compress\"";
        const output = execSync(psCmd, { encoding: 'utf8', windowsHide: true, timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
        if (output) {
          const jsonStart = output.search(/\[|\{/);
          if (jsonStart !== -1) {
            let processes = JSON.parse(output.slice(jsonStart));
            if (!Array.isArray(processes)) processes = [processes];
            for (const proc of processes) {
              const cmdLine: string = proc.CommandLine || '';
              const pid: number = proc.ProcessID;
              if (!pid) continue;

              const lower = cmdLine.toLowerCase();
              const isCli = (lower.includes('antigravity') || lower.includes('agy')) && !lower.includes('sline');
              const isLang = lower.includes('language_server');
              if (!isCli && !isLang) continue;

              const matchToken = cmdLine.match(/--csrf_token\s+([^\s"']+)/) || cmdLine.match(/--csrf_token=([^\s"']+)/);
              const token = matchToken ? matchToken[1] || '' : '';
              candidates.push({
                pid,
                csrf_token: token,
                score: (isCli ? 40 : 0) + (isLang ? 20 : 0) + (token ? 10 : 0),
                kind: isCli ? 'cli' : 'language_server'
              });
            }
          }
        }
      } catch {}
    } else {
      try {
        const output = execSync('ps auxww', { encoding: 'utf8', windowsHide: true, timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] });
        const lines = output.split('\n');
        for (const line of lines) {
          const lower = line.toLowerCase();
          const isCli = (/\bagy(\s|$)/.test(lower) || lower.includes('antigravity-cli')) && !lower.includes('sline');
          const isLang = lower.includes('language_server');
          if (!isCli && !isLang) continue;

          const parts = line.trim().split(/\s+/);
          if (parts.length < 11) continue;
          const pid = parseInt(parts[1] || '', 10);
          if (isNaN(pid)) continue;

          const matchToken = line.match(/--csrf_token(?:=|\s+)([^\s"']+)/);
          const token = matchToken ? matchToken[1] || '' : '';
          candidates.push({
            pid,
            csrf_token: token,
            score: (isCli ? 40 : 0) + (isLang ? 20 : 0) + (token ? 10 : 0),
            kind: isCli ? 'cli' : 'language_server'
          });
        }
      } catch {}
    }
  } catch {}

  return candidates.sort((a, b) => b.score - a.score);
}

/**
 * Finds listening TCP ports for a given PID.
 */
export function getListeningPorts(pid: number): number[] {
  const ports: number[] = [];
  try {
    if (process.platform === 'win32') {
      const output = execSync(`netstat -ano | findstr ${pid}`, { encoding: 'utf8', windowsHide: true, timeout: 1500, stdio: ['ignore', 'pipe', 'ignore'] });
      const matches = output.matchAll(/TCP\s+(?:127\.0\.0\.1|0\.0\.0\.0):(\d+).*?LISTENING/g);
      for (const m of matches) {
        const port = parseInt(m[1] || '', 10);
        if (!isNaN(port) && !ports.includes(port)) ports.push(port);
      }
    } else {
      const output = execSync(`lsof -nP -a -p ${pid} -iTCP -sTCP:LISTEN`, { encoding: 'utf8', windowsHide: true, timeout: 1500, stdio: ['ignore', 'pipe', 'ignore'] });
      const matches = output.matchAll(/:(\d+)\s+\(LISTEN\)/g);
      for (const m of matches) {
        const port = parseInt(m[1] || '', 10);
        if (!isNaN(port) && !ports.includes(port)) ports.push(port);
      }
    }
  } catch {}
  return ports.sort((a, b) => a - b);
}

/**
 * Connect RPC request helper supporting HTTPS and HTTP fallback.
 */
function postConnectRpc(port: number, servicePath: string, csrfToken: string, payload: unknown): Promise<any> {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(payload);
    const headers = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'Connect-Protocol-Version': '1',
      'X-Codeium-Csrf-Token': csrfToken,
      'Content-Length': Buffer.byteLength(postData)
    };

    const options = {
      hostname: '127.0.0.1',
      port,
      path: servicePath,
      method: 'POST',
      rejectUnauthorized: false,
      timeout: 2000,
      headers
    };

    const tryHttp = () => {
      const reqHttp = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(data));
            } catch (e) {
              reject(e);
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode}`));
          }
        });
      });
      reqHttp.on('error', (e) => reject(e));
      reqHttp.on('timeout', () => {
        reqHttp.destroy();
        reject(new Error('timeout'));
      });
      reqHttp.write(postData);
      reqHttp.end();
    };

    const reqHttps = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}`));
        }
      });
    });

    reqHttps.on('error', () => {
      // Fallback to HTTP if HTTPS handshake fails
      tryHttp();
    });
    reqHttps.on('timeout', () => {
      reqHttps.destroy();
      reject(new Error('timeout'));
    });
    reqHttps.write(postData);
    reqHttps.end();
  });
}

/**
 * Connect RPC request to LanguageServerService/GetUserStatus.
 */
export function requestUserStatus(port: number, csrfToken: string): Promise<any> {
  return postConnectRpc(
    port,
    '/exa.language_server_pb.LanguageServerService/GetUserStatus',
    csrfToken,
    { metadata: { ideName: 'antigravity', extensionName: 'antigravity', locale: 'en' } }
  );
}

/**
 * Connect RPC request to LanguageServerService/RetrieveUserQuotaSummary.
 */
export function requestQuotaSummary(port: number, csrfToken: string): Promise<any> {
  return postConnectRpc(
    port,
    '/exa.language_server_pb.LanguageServerService/RetrieveUserQuotaSummary',
    csrfToken,
    { metadata: { ideName: 'antigravity', extensionName: 'antigravity', locale: 'en' } }
  );
}

/**
 * Extracts weekly quota buckets from a RetrieveUserQuotaSummary response.
 */
export function parseWeeklyBuckets(summaryResponse: any): Record<string, { remaining_percentage: number; reset_time?: string; refreshes_in?: string }> {
  const weekly: Record<string, { remaining_percentage: number; reset_time?: string; refreshes_in?: string }> = {};
  if (!summaryResponse) return weekly;
  const resObj = summaryResponse.response || summaryResponse;
  if (!resObj.groups || !Array.isArray(resObj.groups)) return weekly;

  for (const group of resObj.groups) {
    if (!group.buckets || !Array.isArray(group.buckets)) continue;
    for (const bucket of group.buckets) {
      const windowVal = String(bucket.window || bucket.windowVal || '').toLowerCase();
      const durationVal = String(bucket.duration || '').toLowerCase();
      if (windowVal !== 'weekly' && durationVal !== '7d') continue;

      const poolType = String(bucket.poolType || bucket.pool_type || '').toUpperCase();
      const bucketId = String(bucket.bucketId || bucket.bucket_id || '').toLowerCase();

      let pool = 'gemini';
      if (poolType === '3P' || bucketId.includes('3p')) {
        pool = '3p';
      } else if (bucketId) {
        pool = bucketId.replace(/-weekly$/, '');
      }

      let fraction = 1;
      const remainingField = bucket.remainingPercentage !== undefined
        ? bucket.remainingPercentage
        : (bucket.remainingFraction !== undefined
            ? bucket.remainingFraction
            : (bucket.remaining_percentage !== undefined
                ? bucket.remaining_percentage
                : bucket.remaining));

      if (remainingField !== undefined && remainingField !== null) {
        fraction = parseFloat(remainingField);
      } else if (bucket.resetTime || bucket.reset || bucket.resetTimestamp || bucket.reset_timestamp) {
        fraction = 0;
      }

      const remainingNum = fraction > 1 ? fraction : fraction * 100;
      const remaining = Math.max(0, Math.min(100, remainingNum));

      const entry: { remaining_percentage: number; reset_time?: string; refreshes_in?: string } = {
        remaining_percentage: remaining
      };

      const resetTime = bucket.resetTime || bucket.reset || bucket.resetTimestamp || bucket.reset_timestamp;
      if (resetTime) {
        entry.reset_time = String(resetTime);
        entry.refreshes_in = formatResetTime(String(resetTime));
      }

      if (!weekly[pool] || entry.remaining_percentage < weekly[pool]!.remaining_percentage) {
        weekly[pool] = entry;
      }
    }
  }
  return weekly;
}

/**
 * Main quota scraping workflow.
 */
export async function scrapeQuota(): Promise<QuotaCacheData | null> {
  const candidates = findServerCandidates();
  const allModels: Record<string, any> = {};
  const weekly: Record<string, any> = {};
  let accountEmail = '';
  let planTierName = '';
  let planStatusData: Record<string, unknown> = {};

  for (const info of candidates) {
    const ports = getListeningPorts(info.pid);
    for (const port of ports) {
      try {
        const userStatusRes = await requestUserStatus(port, info.csrf_token);
        const userStatus = userStatusRes.userStatus || userStatusRes.user || {};

        if (userStatus.email) accountEmail = userStatus.email;
        if (userStatus.userTier?.name) planTierName = userStatus.userTier.name;
        if (userStatus.planTier) planTierName = userStatus.planTier;
        if (userStatus.planStatus) planStatusData = userStatus.planStatus;

        const cascade = userStatus.cascadeModelConfigData || userStatus.models || {};
        const modelConfigs = cascade.clientModelConfigs || (Array.isArray(userStatusRes.models) ? userStatusRes.models : []);

        for (const model of modelConfigs) {
          const quotaInfo = model.quotaInfo || model.quota;
          if (!quotaInfo) continue;

          let fraction = 1;
          if (quotaInfo.remainingPercentage !== undefined) {
            fraction = parseFloat(quotaInfo.remainingPercentage);
          } else if (quotaInfo.remainingFraction !== undefined) {
            fraction = parseFloat(quotaInfo.remainingFraction);
          } else if (quotaInfo.resetTime || quotaInfo.resetTimestamp) {
            fraction = 0;
          }

          const label = model.label || (model.modelOrAlias && model.modelOrAlias.model) || model.modelId || 'Unknown';
          const remainingNum = fraction > 1 ? fraction : fraction * 100;
          const remaining = Math.max(0, Math.min(100, remainingNum));

          const entry: any = {
            name: label,
            remaining_percentage: remaining
          };

          const resetTime = quotaInfo.resetTime || quotaInfo.resetTimestamp;
          if (resetTime) {
            entry.reset_time = resetTime;
            entry.refreshes_in = formatResetTime(resetTime);
          }

          const normKey = label.toLowerCase().replace(/[^a-z0-9]+/g, '');
          if (!allModels[normKey] || entry.remaining_percentage < allModels[normKey].remaining_percentage) {
            allModels[normKey] = entry;
          }
        }

        try {
          const summaryRes = await requestQuotaSummary(port, info.csrf_token);
          const parsedWeekly = parseWeeklyBuckets(summaryRes);
          for (const pool of Object.keys(parsedWeekly)) {
            if (!weekly[pool] || parsedWeekly[pool]!.remaining_percentage < weekly[pool]!.remaining_percentage) {
              weekly[pool] = parsedWeekly[pool];
            }
          }
        } catch {}
      } catch {}
    }
  }

  if (Object.keys(allModels).length > 0 || Object.keys(weekly).length > 0) {
    const cacheData: QuotaCacheData = {
      models: allModels,
      weekly,
      updatedAt: Date.now(),
      email: accountEmail,
      planTier: planTierName,
      planStatus: planStatusData
    };
    writeQuotaCache(cacheData);
    return cacheData;
  }

  return null;
}

/**
 * Triggers detached background worker if quota cache is missing or stale (>30s).
 */
export function triggerQuotaUpdateIfNeeded(cache: QuotaCacheData | null, now: number = Date.now()): boolean {
  const isStale = !cache || !cache.updatedAt || (now - cache.updatedAt) > 30000;
  if (!isStale) return false;

  try {
    let scriptDir = '';
    try {
      scriptDir = path.dirname(fileURLToPath(import.meta.url));
    } catch {
      scriptDir = process.cwd();
    }

    const candidatePaths = [
      path.join(os.homedir(), '.gemini', 'antigravity-cli', 'hooks', 'fetch-local-quota.mjs'),
      path.join(os.homedir(), '.gemini', 'hooks', 'fetch-local-quota.mjs'),
      path.resolve(scriptDir, 'fetch-local-quota.mjs'),
      path.resolve(scriptDir, '../dist/fetch-local-quota.mjs'),
      path.resolve(process.cwd(), 'packages/sline/dist/fetch-local-quota.mjs'),
      path.resolve(process.cwd(), 'dist/fetch-local-quota.mjs')
    ];

    let scriptPath = '';
    for (const p of candidatePaths) {
      if (fs.existsSync(p)) {
        scriptPath = p;
        break;
      }
    }

    if (scriptPath) {
      const proc = spawn('node', [scriptPath], {
        env: { ...process.env, DISABLE_QUOTA_HOOK: '1' },
        stdio: 'ignore',
        detached: true,
        windowsHide: true
      });
      proc.on('error', () => {});
      proc.unref();
      return true;
    }
  } catch {}

  return false;
}

// Auto-run if executed directly
if (process.argv[1]) {
  const resolvedArg = path.resolve(process.argv[1]);
  const isDirectEntry = import.meta.url === pathToFileURL(resolvedArg).href;
  const isNameMatch = resolvedArg.endsWith('fetch-local-quota.mjs');
  if (isDirectEntry || isNameMatch) {
    scrapeQuota().catch(() => {});
  }
}
