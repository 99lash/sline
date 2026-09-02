// Lightweight zero-dependency test framework compatible with Node.js ESM

let currentSuite = null;
const allSuites = [];

class AssertionError extends Error {
  constructor(message, actual, expected) {
    super(message);
    this.name = "AssertionError";
    this.actual = actual;
    this.expected = expected;
  }
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
    if (!deepEqual(a[k], b[k])) return false;
  }
  return true;
}

class Expectation {
  constructor(actual, isNot = false) {
    this.actual = actual;
    this.isNot = isNot;
  }

  get not() {
    return new Expectation(this.actual, !this.isNot);
  }

  _check(pass, message, expected) {
    const shouldPass = !this.isNot;
    if (pass !== shouldPass) {
      const formattedMsg = this.isNot ? `[NOT] ${message}` : message;
      throw new AssertionError(formattedMsg, this.actual, expected);
    }
  }

  toBe(expected) {
    this._check(
      Object.is(this.actual, expected),
      `Expected ${JSON.stringify(this.actual)} to be ${JSON.stringify(expected)}`,
      expected
    );
  }

  toEqual(expected) {
    this._check(
      deepEqual(this.actual, expected),
      `Expected ${JSON.stringify(this.actual)} to deeply equal ${JSON.stringify(expected)}`,
      expected
    );
  }

  toBeTruthy() {
    this._check(
      Boolean(this.actual),
      `Expected ${JSON.stringify(this.actual)} to be truthy`,
      true
    );
  }

  toBeFalsy() {
    this._check(
      !this.actual,
      `Expected ${JSON.stringify(this.actual)} to be falsy`,
      false
    );
  }

  toBeNull() {
    this._check(
      this.actual === null,
      `Expected ${JSON.stringify(this.actual)} to be null`,
      null
    );
  }

  toBeUndefined() {
    this._check(
      this.actual === undefined,
      `Expected ${JSON.stringify(this.actual)} to be undefined`,
      undefined
    );
  }

  toBeDefined() {
    this._check(
      this.actual !== undefined,
      `Expected value to be defined, got undefined`,
      "defined"
    );
  }

  toBeGreaterThan(expected) {
    this._check(
      this.actual > expected,
      `Expected ${this.actual} to be > ${expected}`,
      expected
    );
  }

  toBeGreaterThanOrEqual(expected) {
    this._check(
      this.actual >= expected,
      `Expected ${this.actual} to be >= ${expected}`,
      expected
    );
  }

  toBeLessThan(expected) {
    this._check(
      this.actual < expected,
      `Expected ${this.actual} to be < ${expected}`,
      expected
    );
  }

  toBeLessThanOrEqual(expected) {
    this._check(
      this.actual <= expected,
      `Expected ${this.actual} to be <= ${expected}`,
      expected
    );
  }

  toContain(item) {
    let pass = false;
    if (typeof this.actual === "string" || Array.isArray(this.actual)) {
      pass = this.actual.includes(item);
    } else if (this.actual instanceof Set || this.actual instanceof Map) {
      pass = this.actual.has(item);
    }
    this._check(
      pass,
      `Expected ${JSON.stringify(this.actual)} to contain ${JSON.stringify(item)}`,
      item
    );
  }

  toMatch(pattern) {
    const reg = typeof pattern === "string" ? new RegExp(pattern) : pattern;
    this._check(
      reg.test(String(this.actual)),
      `Expected ${JSON.stringify(this.actual)} to match ${reg}`,
      reg
    );
  }

  toHaveLength(len) {
    const actualLen = this.actual?.length ?? this.actual?.size;
    this._check(
      actualLen === len,
      `Expected length ${actualLen} to be ${len}`,
      len
    );
  }

  toThrow(expected) {
    if (typeof this.actual !== "function") {
      throw new Error("expect(fn).toThrow requires a function");
    }
    let threw = false;
    let thrownError = null;
    try {
      this.actual();
    } catch (err) {
      threw = true;
      thrownError = err;
    }
    if (!threw) {
      this._check(false, "Expected function to throw an error, but it did not", expected);
      return;
    }
    if (expected) {
      if (typeof expected === "string") {
        this._check(
          thrownError.message.includes(expected),
          `Expected error message to include "${expected}", got "${thrownError.message}"`,
          expected
        );
      } else if (expected instanceof RegExp) {
        this._check(
          expected.test(thrownError.message),
          `Expected error message to match ${expected}, got "${thrownError.message}"`,
          expected
        );
      } else if (typeof expected === "function") {
        this._check(
          thrownError instanceof expected,
          `Expected error to be instance of ${expected.name}`,
          expected
        );
      }
    } else {
      this._check(true, "Threw error as expected", true);
    }
  }
}

export function expect(actual) {
  return new Expectation(actual);
}

export function describe(name, fn) {
  const suite = {
    name,
    tests: [],
    beforeEach: [],
    afterEach: [],
    beforeAll: [],
    afterAll: [],
    parent: currentSuite
  };
  if (currentSuite) {
    currentSuite.tests.push(suite);
  } else {
    allSuites.push(suite);
  }
  const prev = currentSuite;
  currentSuite = suite;
  fn();
  currentSuite = prev;
}

export function it(name, fn) {
  const testCase = { name, fn, type: "test" };
  if (currentSuite) {
    currentSuite.tests.push(testCase);
  } else {
    allSuites.push({ name: "Global", tests: [testCase], beforeEach: [], afterEach: [], beforeAll: [], afterAll: [] });
  }
}

export const test = it;

export function beforeEach(fn) {
  if (currentSuite) currentSuite.beforeEach.push(fn);
}

export function afterEach(fn) {
  if (currentSuite) currentSuite.afterEach.push(fn);
}

export function beforeAll(fn) {
  if (currentSuite) currentSuite.beforeAll.push(fn);
}

export function afterAll(fn) {
  if (currentSuite) currentSuite.afterAll.push(fn);
}

function collectHooks(suite, hookName, reverse = false) {
  const hooks = [];
  let cur = suite;
  while (cur) {
    if (cur[hookName] && cur[hookName].length > 0) {
      hooks.push(...cur[hookName]);
    }
    cur = cur.parent;
  }
  return reverse ? hooks : hooks.reverse();
}

export async function runSuite(suite = null) {
  const suitesToRun = suite ? [suite] : allSuites;
  const results = {
    passed: 0,
    failed: 0,
    skipped: 0,
    total: 0,
    durationMs: 0,
    errors: []
  };

  const startTime = Date.now();

  async function executeSuite(s, ancestry = []) {
    const fullAncestry = [...ancestry, s.name];
    for (const hook of s.beforeAll) {
      await hook();
    }

    for (const item of s.tests) {
      if (item.type === "test") {
        results.total++;
        const testTitle = [...fullAncestry, item.name].join(" > ");
        try {
          // Run all ancestor beforeHooks from top to current
          const beforeHooks = collectHooks(s, "beforeEach", false);
          for (const hook of beforeHooks) {
            await hook();
          }
          await item.fn();
          // Run all afterHooks from current to top
          const afterHooks = collectHooks(s, "afterEach", true);
          for (const hook of afterHooks) {
            await hook();
          }
          results.passed++;
        } catch (err) {
          results.failed++;
          results.errors.push({
            title: testTitle,
            error: err.message,
            stack: err.stack
          });
        }
      } else {
        await executeSuite(item, fullAncestry);
      }
    }

    for (const hook of s.afterAll) {
      await hook();
    }
  }

  for (const s of suitesToRun) {
    await executeSuite(s);
  }

  results.durationMs = Date.now() - startTime;
  return results;
}

export function resetSuites() {
  allSuites.length = 0;
  currentSuite = null;
}
