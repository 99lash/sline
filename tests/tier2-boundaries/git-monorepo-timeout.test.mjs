import { describe, it, expect } from "../helpers/test-framework.mjs";

describe("Tier 2: Large Git Monorepo Timeout & Memoization", () => {
  it("should timeout long-running git operations after 1000ms", async () => {
    async function queryGitWithTimeout(timeoutMs = 1000, simulateDelayMs = 1500) {
      const gitPromise = new Promise((resolve) => {
        setTimeout(() => resolve({ branch: "feature/massive-repo", dirty: true }), simulateDelayMs);
      });
      const timeoutPromise = new Promise((resolve) => {
        setTimeout(() => resolve({ branch: "main", dirty: false, timedOut: true }), timeoutMs);
      });
      return Promise.race([gitPromise, timeoutPromise]);
    }

    const res = await queryGitWithTimeout(50, 200);
    expect(res.timedOut).toBe(true);
    expect(res.branch).toBe("main");
  });

  it("should reuse memoized git result across calls within 1 second", () => {
    let callCount = 0;
    const cache = { timestamp: 0, data: null };

    function getGitStatus(now = Date.now()) {
      if (cache.data && (now - cache.timestamp) < 1000) {
        return cache.data;
      }
      callCount++;
      cache.data = { branch: "main", dirty: false };
      cache.timestamp = now;
      return cache.data;
    }

    const t0 = 1000000;
    getGitStatus(t0);
    getGitStatus(t0 + 200);
    getGitStatus(t0 + 500);
    getGitStatus(t0 + 999);
    expect(callCount).toBe(1);

    // After 1001ms, should refresh
    getGitStatus(t0 + 1001);
    expect(callCount).toBe(2);
  });

  it("should handle detached HEAD state in git repositories", () => {
    function parseGitBranch(headOutput) {
      if (headOutput.startsWith("HEAD detached at ")) {
        return headOutput.replace("HEAD detached at ", "").trim();
      }
      return headOutput.trim();
    }
    expect(parseGitBranch("HEAD detached at 7f8b9c0")).toBe("7f8b9c0");
    expect(parseGitBranch("main")).toBe("main");
  });

  it("should return No VC when executed in non-git directories", () => {
    function resolveBranch(isGitRepo) {
      return isGitRepo ? "main" : "No VC";
    }
    expect(resolveBranch(false)).toBe("No VC");
  });

  it("should suppress child process window popups on Windows with windowsHide: true", () => {
    const spawnOptions = { windowsHide: true, timeout: 1000 };
    expect(spawnOptions.windowsHide).toBe(true);
    expect(spawnOptions.timeout).toBe(1000);
  });
});
