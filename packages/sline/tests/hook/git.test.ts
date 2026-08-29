import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {
  parseGitBranch,
  getGitStatus,
  clearGitCache,
  resolveGitBin,
  MEMOIZATION_TTL_MS
} from '../../src/hook/git.js';

describe('Hook Runtime: git query & memoization', () => {
  let tempDir: string;

  beforeEach(() => {
    clearGitCache();
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sline-git-test-'));
  });

  afterEach(() => {
    clearGitCache();
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  });

  describe('parseGitBranch', () => {
    it('parses normal branch name', () => {
      expect(parseGitBranch('main\n')).toBe('main');
      expect(parseGitBranch('feature/fast-hook')).toBe('feature/fast-hook');
    });

    it('parses detached HEAD from "HEAD detached at <tag>"', () => {
      expect(parseGitBranch('HEAD detached at v1.2.0')).toBe('v1.2.0');
    });

    it('parses detached HEAD from "HEAD detached from <hash>"', () => {
      expect(parseGitBranch('HEAD detached from 8f9a2b1')).toBe('8f9a2b1');
    });

    it('trims extraneous whitespace', () => {
      expect(parseGitBranch('   release/2026-08   \n')).toBe('release/2026-08');
    });
  });

  describe('resolveGitBin', () => {
    it('returns a valid git executable identifier', () => {
      const gitBin = resolveGitBin();
      expect(typeof gitBin).toBe('string');
      expect(gitBin.length).toBeGreaterThan(0);
    });
  });

  describe('getGitStatus', () => {
    it('queries active git repository successfully', () => {
      const status = getGitStatus(process.cwd(), 'en', 1000);
      expect(status.vcsType).toBe('git');
      expect(typeof status.branch).toBe('string');
      expect(status.branch.length).toBeGreaterThan(0);
      expect(typeof status.dirty).toBe('boolean');
    });

    it('returns memoized result within 1000ms TTL', () => {
      const status1 = getGitStatus(process.cwd(), 'en', 1000);
      const status2 = getGitStatus(process.cwd(), 'en', 1500); // 500ms later (< 1000ms TTL)
      expect(status2).toEqual(status1);
    });

    it('refreshes git query after TTL expires', () => {
      const status1 = getGitStatus(process.cwd(), 'en', 1000);
      const status2 = getGitStatus(process.cwd(), 'en', 1000 + MEMOIZATION_TTL_MS + 100);
      expect(status2.vcsType).toBe('git');
    });

    it('handles non-git directory with fallback label in English', () => {
      const status = getGitStatus(tempDir, 'en', 2000);
      expect(status.branch).toBe('No VC');
      expect(status.dirty).toBe(false);
      expect(status.vcsType).toBe('none');
    });

    it('handles non-git directory with fallback label in zh-tw', () => {
      clearGitCache();
      const status = getGitStatus(tempDir, 'zh-tw', 3000);
      expect(status.branch).toBe('無版本控制');
      expect(status.vcsType).toBe('none');
    });

    it('handles non-git directory with fallback label in ja', () => {
      clearGitCache();
      const status = getGitStatus(tempDir, 'ja', 4000);
      expect(status.branch).toBe('バージョン管理なし');
      expect(status.vcsType).toBe('none');
    });
  });
});
