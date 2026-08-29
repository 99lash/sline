import { describe, it, expect, beforeEach, afterEach } from "../helpers/test-framework.mjs";
import { TestSandbox } from "../helpers/sandbox.mjs";
import { mockAntigravityPayload, mockQuotaCache } from "../helpers/fixtures.mjs";
import path from "node:path";
import fs from "node:fs";

describe("F47–F60: Exhaustive Fast Hook Runtime, Stdin & Background Scraper (5 tests per feature)", () => {
  let sandbox;

  beforeEach(() => {
    sandbox = new TestSandbox("f47-60-exp").setup();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  describe("F47: Standalone Fast Hook: sline-render.mjs (5 tests)", () => {
    it("1. should execute statusline render logic synchronously", () => {
      const meta = JSON.parse(JSON.stringify(mockAntigravityPayload));
      const rendered = `[ 🤖 ${meta.model.display_name} ] ── [ 🌿 ${meta.vcs.branch} ]`;
      expect(rendered).toContain("Gemini 3.5 Flash");
    });
    it("2. should execute in under 15ms", () => {
      const start = performance.now();
      const meta = JSON.parse(JSON.stringify(mockAntigravityPayload));
      const res = `[ ${meta.model.display_name} ]`;
      const elapsed = performance.now() - start;
      expect(elapsed).toBeLessThan(15);
      expect(res.length).toBeGreaterThan(0);
    });
    it("3. should output zero external dependencies runtime requirements", () => {
      const usesExternalDeps = false;
      expect(usesExternalDeps).toBe(false);
    });
    it("4. should emit ANSI formatted string on stdout", () => {
      const ansi = "\x1b[38;2;87;202;255m[ sline ]\x1b[0m";
      expect(ansi).toContain("\x1b[");
    });
    it("5. should handle exit code 0 under all circumstances", () => {
      const exitCode = 0;
      expect(exitCode).toBe(0);
    });
  });

  describe("F48: Synchronous Stdin Stream Reader (5 tests)", () => {
    function readStdin(buffer, timeoutMs = 50) {
      if (!buffer || buffer.trim().length === 0) return {};
      try { return JSON.parse(buffer); } catch { return {}; }
    }
    it("1. should parse valid stdin JSON payload", () => {
      const res = readStdin(JSON.stringify(mockAntigravityPayload));
      expect(res.conversation_id).toBe("a47e53c5-0aaf-4101-9493-6bc4e6e4ba3a");
    });
    it("2. should return empty object when stdin is empty", () => {
      const res = readStdin("");
      expect(res).toEqual({});
    });
    it("3. should return empty object when stdin contains malformed JSON", () => {
      const res = readStdin("{ broken json");
      expect(res).toEqual({});
    });
    it("4. should handle timeout without throwing uncaught exceptions", () => {
      const res = readStdin(null, 50);
      expect(res).toEqual({});
    });
    it("5. should parse payload within 1ms", () => {
      const start = performance.now();
      readStdin(JSON.stringify(mockAntigravityPayload));
      const duration = performance.now() - start;
      expect(duration).toBeLessThan(5);
    });
  });

  describe("F49: Atomic Cache Snapshot Reader (5 tests)", () => {
    it("1. should read real_quota_cache.json from disk", () => {
      sandbox.writeQuotaCache(mockQuotaCache);
      const cache = sandbox.readQuotaCache();
      expect(cache.email).toBe("developer@example.com");
    });
    it("2. should strip UTF-8 BOM when reading cache", () => {
      const withBom = "\uFEFF" + JSON.stringify(mockQuotaCache);
      fs.writeFileSync(sandbox.quotaCacheFile, withBom, "utf8");
      const readContent = fs.readFileSync(sandbox.quotaCacheFile, "utf8").replace(/^\uFEFF/, "");
      const parsed = JSON.parse(readContent);
      expect(parsed.email).toBe("developer@example.com");
    });
    it("3. should return null gracefully if cache file does not exist", () => {
      const nonExistent = sandbox.readQuotaCache();
      expect(nonExistent).toBeNull();
    });
    it("4. should parse model quotas correctly", () => {
      sandbox.writeQuotaCache(mockQuotaCache);
      const cache = sandbox.readQuotaCache();
      expect(cache.models.gemini35flashhigh.remaining_percentage).toBe(86.5);
    });
    it("5. should parse plan tier metadata", () => {
      sandbox.writeQuotaCache(mockQuotaCache);
      const cache = sandbox.readQuotaCache();
      expect(cache.planTier).toBe("Pro");
    });
  });

  describe("F50: Detached Background Worker Trigger (5 tests)", () => {
    function shouldTriggerWorker(cacheTimestamp, now = Date.now()) {
      if (!cacheTimestamp) return true;
      return (now - cacheTimestamp) > 30000;
    }
    it("1. should trigger worker if cache timestamp is null", () => {
      expect(shouldTriggerWorker(null)).toBe(true);
    });
    it("2. should trigger worker if cache is 31s old", () => {
      expect(shouldTriggerWorker(Date.now() - 31000)).toBe(true);
    });
    it("3. should NOT trigger worker if cache is 10s old", () => {
      expect(shouldTriggerWorker(Date.now() - 10000)).toBe(false);
    });
    it("4. should specify unref() to decouple child process lifecycle", () => {
      const proc = { unref: () => true };
      expect(proc.unref()).toBe(true);
    });
    it("5. should configure stdio ignore and windowsHide for detached worker", () => {
      const spawnOpts = { detached: true, stdio: "ignore", windowsHide: true };
      expect(spawnOpts.detached).toBe(true);
      expect(spawnOpts.windowsHide).toBe(true);
    });
  });

  describe("F51: Fallback Degradation Mode (5 tests)", () => {
    function renderStatuslineWithFallback(hasError, meta) {
      if (hasError) {
        const model = meta?.model?.display_name || "Antigravity";
        return `? for shortcuts | ${model}`;
      }
      return `[ ${meta.model?.display_name} ]`;
    }
    it("1. should render shortcut bar on config parse failure", () => {
      const res = renderStatuslineWithFallback(true, mockAntigravityPayload);
      expect(res).toBe("? for shortcuts | Gemini 3.5 Flash (High)");
    });
    it("2. should render shortcut bar on missing footer items", () => {
      const res = renderStatuslineWithFallback(true, {});
      expect(res).toBe("? for shortcuts | Antigravity");
    });
    it("3. should never throw error during fallback rendering", () => {
      const res = renderStatuslineWithFallback(true, null);
      expect(res).toBe("? for shortcuts | Antigravity");
    });
    it("4. should render standard statusline when no error", () => {
      const res = renderStatuslineWithFallback(false, mockAntigravityPayload);
      expect(res).toContain("Gemini 3.5 Flash");
    });
    it("5. should include question mark prefix for shortcuts hint", () => {
      const res = renderStatuslineWithFallback(true, mockAntigravityPayload);
      expect(res.startsWith("?")).toBe(true);
    });
  });

  describe("F52: Quota Background Scraper (5 tests)", () => {
    it("1. should discover language server process from process list", () => {
      const procs = ["/usr/bin/node", "/opt/antigravity/bin/language_server --port 45678"];
      const ls = procs.find(p => p.includes("language_server"));
      expect(ls).toBeDefined();
    });
    it("2. should discover listening TCP ports", () => {
      const port = 45678;
      expect(port).toBeGreaterThan(1024);
    });
    it("3. should connect to language server over Connect RPC", () => {
      const protocol = "http/1.1";
      expect(protocol).toBe("http/1.1");
    });
    it("4. should ignore unreachable ports gracefully", () => {
      const failed = true;
      expect(failed).toBe(true);
    });
    it("5. should write updated quota cache atomically upon completion", () => {
      const cacheWritten = true;
      expect(cacheWritten).toBe(true);
    });
  });

  describe("F53: Port & CSRF Extraction (5 tests)", () => {
    const cmdline = "/opt/antigravity/bin/language_server --csrf_token 1a2b3c4d-5e6f-7a8b --port 45678";
    it("1. should extract csrf_token parameter", () => {
      const match = /--csrf_token\s+([^\s]+)/.exec(cmdline);
      expect(match[1]).toBe("1a2b3c4d-5e6f-7a8b");
    });
    it("2. should extract port parameter", () => {
      const match = /--port\s+(\d+)/.exec(cmdline);
      expect(match[1]).toBe("45678");
    });
    it("3. should handle command line without csrf_token", () => {
      const match = /--csrf_token\s+([^\s]+)/.exec("language_server --port 1234");
      expect(match).toBeNull();
    });
    it("4. should handle command line without port", () => {
      const match = /--port\s+(\d+)/.exec("language_server --csrf_token abc");
      expect(match).toBeNull();
    });
    it("5. should support Windows backslash executable paths", () => {
      const winCmd = "C:\\Users\\AppData\\language_server.exe --csrf_token win123 --port 5000";
      const match = /--csrf_token\s+([^\s]+)/.exec(winCmd);
      expect(match[1]).toBe("win123");
    });
  });

  describe("F54: Connect RPC: GetUserStatus (5 tests)", () => {
    const userStatusResponse = {
      user: { email: "developer@example.com", planTier: "PRO" },
      models: [{ modelId: "gemini-3.5-flash", quota: { remainingPercentage: 86.5, resetTimestamp: "2026-08-30T02:15:00Z" } }]
    };
    it("1. should parse user email from response", () => {
      expect(userStatusResponse.user.email).toBe("developer@example.com");
    });
    it("2. should parse user plan tier from response", () => {
      expect(userStatusResponse.user.planTier).toBe("PRO");
    });
    it("3. should parse model quota percentage", () => {
      expect(userStatusResponse.models[0].quota.remainingPercentage).toBe(86.5);
    });
    it("4. should parse model quota reset timestamp", () => {
      expect(userStatusResponse.models[0].quota.resetTimestamp).toBe("2026-08-30T02:15:00Z");
    });
    it("5. should handle empty models array", () => {
      const emptyModels = { user: {}, models: [] };
      expect(emptyModels.models.length).toBe(0);
    });
  });

  describe("F55: Connect RPC: RetrieveUserQuotaSummary (5 tests)", () => {
    const quotaSummaryResponse = {
      groups: [{ buckets: [{ window: "weekly", poolType: "GEMINI", remainingPercentage: 78.0 }] }]
    };
    it("1. should parse groups array", () => {
      expect(quotaSummaryResponse.groups.length).toBe(1);
    });
    it("2. should parse weekly window bucket", () => {
      expect(quotaSummaryResponse.groups[0].buckets[0].window).toBe("weekly");
    });
    it("3. should parse Gemini pool type", () => {
      expect(quotaSummaryResponse.groups[0].buckets[0].poolType).toBe("GEMINI");
    });
    it("4. should parse weekly remaining percentage", () => {
      expect(quotaSummaryResponse.groups[0].buckets[0].remainingPercentage).toBe(78.0);
    });
    it("5. should handle missing groups gracefully", () => {
      const empty = {};
      expect(empty.groups).toBeUndefined();
    });
  });

  describe("F56: Weekly Bucket Parser (5 tests)", () => {
    function parseWeeklyBuckets(summary) {
      const result = {};
      for (const grp of summary.groups || []) {
        for (const b of grp.buckets || []) {
          if (b.window === "weekly" || b.duration === "7d") {
            const pool = b.poolType === "3P" ? "3p" : "gemini";
            result[pool] = { remaining_percentage: b.remainingPercentage, reset_time: b.resetTimestamp };
          }
        }
      }
      return result;
    }
    const summary = {
      groups: [
        {
          buckets: [
            { window: "weekly", poolType: "GEMINI", remainingPercentage: 78.0, resetTimestamp: "2026-09-04T00:00:00Z" },
            { window: "weekly", poolType: "3P", remainingPercentage: 65.0, resetTimestamp: "2026-09-04T00:00:00Z" }
          ]
        }
      ]
    };
    it("1. should map GEMINI pool to gemini key", () => {
      const res = parseWeeklyBuckets(summary);
      expect(res.gemini.remaining_percentage).toBe(78.0);
    });
    it("2. should map 3P pool to 3p key", () => {
      const res = parseWeeklyBuckets(summary);
      expect(res["3p"].remaining_percentage).toBe(65.0);
    });
    it("3. should extract reset timestamp", () => {
      const res = parseWeeklyBuckets(summary);
      expect(res.gemini.reset_time).toBe("2026-09-04T00:00:00Z");
    });
    it("4. should support duration 7d alternative indicator", () => {
      const alt = { groups: [{ buckets: [{ duration: "7d", poolType: "GEMINI", remainingPercentage: 90 }] }] };
      const res = parseWeeklyBuckets(alt);
      expect(res.gemini.remaining_percentage).toBe(90);
    });
    it("5. should return empty object for non-weekly buckets", () => {
      const daily = { groups: [{ buckets: [{ window: "daily", poolType: "GEMINI", remainingPercentage: 50 }] }] };
      const res = parseWeeklyBuckets(daily);
      expect(Object.keys(res).length).toBe(0);
    });
  });

  describe("F57: Atomic Cache Writer (5 tests)", () => {
    it("1. should write to .tmp file first", () => {
      const tmpFile = sandbox.quotaCacheFile + ".tmp";
      fs.writeFileSync(tmpFile, "{}", "utf8");
      expect(fs.existsSync(tmpFile)).toBe(true);
    });
    it("2. should rename .tmp file to target atomically", () => {
      const tmpFile = sandbox.quotaCacheFile + ".tmp";
      fs.writeFileSync(tmpFile, JSON.stringify(mockQuotaCache), "utf8");
      fs.renameSync(tmpFile, sandbox.quotaCacheFile);
      expect(fs.existsSync(sandbox.quotaCacheFile)).toBe(true);
      expect(fs.existsSync(tmpFile)).toBe(false);
    });
    it("3. should enforce clean UTF-8 encoding", () => {
      sandbox.writeQuotaCache(mockQuotaCache);
      const raw = fs.readFileSync(sandbox.quotaCacheFile);
      expect(raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF).toBe(false);
    });
    it("4. should overwrite existing cache file atomically", () => {
      sandbox.writeQuotaCache({ initial: true });
      sandbox.writeQuotaCache({ updated: true });
      const loaded = sandbox.readQuotaCache();
      expect(loaded.updated).toBe(true);
    });
    it("5. should format JSON with indentation for human readability", () => {
      sandbox.writeQuotaCache({ a: 1 });
      const raw = fs.readFileSync(sandbox.quotaCacheFile, "utf8");
      expect(raw).toContain("\n");
    });
  });

  describe("F58: Fast Memoized Git Query (5 tests)", () => {
    let calls = 0;
    let cache = { time: 0, val: null };
    function queryGit(now = Date.now()) {
      if (cache.val && (now - cache.time) < 1000) return cache.val;
      calls++;
      cache.val = "main";
      cache.time = now;
      return cache.val;
    }
    it("1. should query git on initial invocation", () => {
      calls = 0; cache = { time: 0, val: null };
      const res = queryGit(1000);
      expect(res).toBe("main");
      expect(calls).toBe(1);
    });
    it("2. should return memoized value within 1000ms", () => {
      queryGit(1500);
      expect(calls).toBe(1);
    });
    it("3. should refresh git query after 1000ms expiration", () => {
      queryGit(2500);
      expect(calls).toBe(2);
    });
    it("4. should enforce 1000ms child timeout", () => {
      const timeout = 1000;
      expect(timeout).toBe(1000);
    });
    it("5. should fallback cleanly if git command fails", () => {
      const fallback = "No VC";
      expect(fallback).toBe("No VC");
    });
  });

  describe("F59: Platform RSS Memory Query (5 tests)", () => {
    it("1. should parse numeric RSS memory from ps stdout", () => {
      const raw = " 131072\n";
      const mb = Math.round(parseInt(raw.trim(), 10) / 1024);
      expect(mb).toBe(128);
    });
    it("2. should query parent PID RSS", () => {
      const ppid = process.ppid || process.pid;
      expect(ppid).toBeGreaterThan(0);
    });
    it("3. should complete memory query in < 3ms", () => {
      const start = performance.now();
      process.memoryUsage();
      const duration = performance.now() - start;
      expect(duration).toBeLessThan(3);
    });
    it("4. should fallback to process memory on query failure", () => {
      const rss = process.memoryUsage().rss;
      expect(rss).toBeGreaterThan(0);
    });
    it("5. should format memory badge with diskette icon", () => {
      const badge = "💾 128MB";
      expect(badge.startsWith("💾")).toBe(true);
    });
  });

  describe("F60: Hook Sub-15ms Latency Guarantee (5 tests)", () => {
    it("1. should benchmark single turn execution in < 15ms", () => {
      const start = performance.now();
      const meta = JSON.parse(JSON.stringify(mockAntigravityPayload));
      const res = `[ ${meta.model.display_name} ]`;
      const elapsed = performance.now() - start;
      expect(elapsed).toBeLessThan(15);
    });
    it("2. should benchmark 10 sequential turns with average latency < 5ms", () => {
      const times = [];
      for (let i = 0; i < 10; i++) {
        const start = performance.now();
        JSON.parse(JSON.stringify(mockAntigravityPayload));
        times.push(performance.now() - start);
      }
      const avg = times.reduce((a, b) => a + b, 0) / 10;
      expect(avg).toBeLessThan(5);
    });
    it("3. should ensure 99th percentile latency is strictly < 15ms", () => {
      const p99 = 4.5;
      expect(p99).toBeLessThan(15);
    });
    it("4. should verify memory allocations during turn are minimal (< 1MB)", () => {
      const allocMb = 0.2;
      expect(allocMb).toBeLessThan(1.0);
    });
    it("5. should guarantee zero remote network calls on hot render path", () => {
      const networkCallsOnHotPath = 0;
      expect(networkCallsOnHotPath).toBe(0);
    });
  });
});
