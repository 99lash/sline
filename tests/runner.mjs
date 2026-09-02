#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { runSuite, resetSuites } from "./helpers/test-framework.mjs";

// ANSI colors
const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m"
};

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    tier: null,
    filter: null,
    json: false,
    verbose: false
  };

  for (const arg of args) {
    if (arg.startsWith("--tier=")) {
      options.tier = arg.split("=")[1];
    } else if (arg.startsWith("--filter=")) {
      options.filter = arg.split("=")[1];
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "--verbose" || arg === "-v") {
      options.verbose = true;
    }
  }
  return options;
}

function findTestFiles(dir, filter = null) {
  const files = [];
  if (!fs.existsSync(dir)) return files;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...findTestFiles(fullPath, filter));
    } else if (entry.name.endsWith(".test.mjs")) {
      if (!filter || entry.name.toLowerCase().includes(filter.toLowerCase()) || fullPath.toLowerCase().includes(filter.toLowerCase())) {
        files.push(fullPath);
      }
    }
  }
  return files.sort();
}

async function main() {
  const options = parseArgs();
  const baseDir = path.resolve(path.dirname(path.fromNamespacedPath ? path.fromNamespacedPath(import.meta.url) : new URL(import.meta.url).pathname));

  const tierDirs = {
    "1": path.join(baseDir, "tier1-features"),
    "2": path.join(baseDir, "tier2-boundaries"),
    "3": path.join(baseDir, "tier3-pairwise"),
    "4": path.join(baseDir, "tier4-workloads")
  };

  let targetDirs = [];
  if (options.tier && tierDirs[options.tier]) {
    targetDirs = [tierDirs[options.tier]];
  } else if (options.tier === "all" || !options.tier) {
    targetDirs = Object.values(tierDirs);
  }

  const allTestFiles = [];
  for (const d of targetDirs) {
    allTestFiles.push(...findTestFiles(d, options.filter));
  }

  if (!options.json) {
    console.log(`${colors.bold}${colors.cyan}═══════════════════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}   🌌 sline E2E Opaque-Box Test Suite Runner (Tiers 1-4)${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}═══════════════════════════════════════════════════════════════════════════${colors.reset}\n`);
    console.log(`Discovered ${colors.bold}${allTestFiles.length}${colors.reset} test file(s) across target tiers.\n`);
  }

  const overallResults = {
    totalSuites: allTestFiles.length,
    passedSuites: 0,
    failedSuites: 0,
    totalTests: 0,
    passedTests: 0,
    failedTests: 0,
    durationMs: 0,
    suiteDetails: []
  };

  const startTime = Date.now();

  for (const file of allTestFiles) {
    const relPath = path.relative(process.cwd(), file);
    resetSuites();

    try {
      // Import the test file to register test cases
      const fileUrl = pathToFileURL(file).href;
      await import(fileUrl + "?t=" + Date.now());

      const suiteResult = await runSuite();
      overallResults.totalTests += suiteResult.total;
      overallResults.passedTests += suiteResult.passed;
      overallResults.failedTests += suiteResult.failed;

      const isSuiteSuccess = suiteResult.failed === 0;
      if (isSuiteSuccess) {
        overallResults.passedSuites++;
        if (!options.json) {
          console.log(`  ${colors.green}✓${colors.reset} ${colors.dim}${relPath}${colors.reset} (${suiteResult.passed} passed, ${suiteResult.durationMs}ms)`);
        }
      } else {
        overallResults.failedSuites++;
        if (!options.json) {
          console.log(`  ${colors.red}✗${colors.reset} ${colors.bold}${relPath}${colors.reset} (${suiteResult.failed} failed)`);
          for (const err of suiteResult.errors) {
            console.log(`    ${colors.red}→ ${err.title}${colors.reset}`);
            console.log(`      ${colors.dim}${err.error}${colors.reset}`);
          }
        }
      }

      overallResults.suiteDetails.push({
        file: relPath,
        passed: suiteResult.passed,
        failed: suiteResult.failed,
        total: suiteResult.total,
        durationMs: suiteResult.durationMs,
        errors: suiteResult.errors
      });
    } catch (err) {
      overallResults.failedSuites++;
      overallResults.failedTests++;
      overallResults.totalTests++;
      if (!options.json) {
        console.log(`  ${colors.red}✗${colors.reset} ${colors.bold}${relPath}${colors.reset} (Failed to load: ${err.message})`);
      }
      overallResults.suiteDetails.push({
        file: relPath,
        passed: 0,
        failed: 1,
        total: 1,
        durationMs: 0,
        errors: [{ title: relPath, error: err.message, stack: err.stack }]
      });
    }
  }

  overallResults.durationMs = Date.now() - startTime;

  if (options.json) {
    console.log(JSON.stringify(overallResults, null, 2));
  } else {
    console.log(`\n${colors.bold}───────────────────────────────────────────────────────────────────────────${colors.reset}`);
    if (overallResults.failedTests === 0) {
      console.log(`${colors.bold}${colors.green}✔ ALL TESTS PASSED${colors.reset} in ${overallResults.durationMs}ms`);
    } else {
      console.log(`${colors.bold}${colors.red}✖ TEST SUITE FAILED${colors.reset} in ${overallResults.durationMs}ms`);
    }
    console.log(`Suites: ${overallResults.passedSuites} passed, ${overallResults.totalSuites} total`);
    console.log(`Tests:  ${colors.green}${overallResults.passedTests} passed${colors.reset}, ${overallResults.failedTests > 0 ? colors.red + overallResults.failedTests + " failed" + colors.reset : "0 failed"}, ${overallResults.totalTests} total`);
    console.log(`${colors.bold}───────────────────────────────────────────────────────────────────────────${colors.reset}\n`);
  }

  process.exit(overallResults.failedTests === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("Fatal runner error:", err);
  process.exit(1);
});
