# Stable User vs. Dev Config Isolation Guide

If you both **use `sline` daily** (your stable global statusline in `agy`) and **develop `sline`** locally (editing code, running tests, or previewing worktrees), this document is the single lookup reference for how the two environments stay completely separate — with zero hidden magic.

---

## 1. Side-by-Side Comparison: Stable User vs. Dev vs. Tests

| Concern | Stable User Environment (`sline`, global `agy`) | Isolated Dev TUI (`pnpm dev:tui`) | Isolated Dev `agy` Footer (`pnpm dev:hook` + `agy`) | Automated Tests (`pnpm test`) |
|---|---|---|---|---|
| **Config file** | `~/.config/sline/config.json` | `./.sline-dev/config.json` | `./.sline-dev/config.json` | `<os.tmpdir()>/sline-vitest-sandbox-*/config.json` |
| **Deployed hooks** | `~/.gemini/antigravity-cli/hooks/sline-render.mjs` | `./.sline-dev/home/.gemini/antigravity-cli/hooks/` | `./.sline-dev/hook.mjs` (wraps `packages/sline/dist/sline-render.mjs`) | `<os.tmpdir()>/sline-vitest-sandbox-*/home/.gemini/...` |
| **Global Gemini settings** | `~/.gemini/settings.json` & `~/.gemini/antigravity-cli/settings.json` | `./.sline-dev/home/.gemini/...` | Untouched | `<os.tmpdir()>/sline-vitest-sandbox-*/home/.gemini/...` |
| **Project Gemini settings** | `<project>/.gemini/settings.json` | `./.sline-dev/workspace/.gemini/settings.json` | `./.gemini/settings.json` (this worktree only) | `<os.tmpdir()>/sline-vitest-sandbox-*/workspace/.gemini/...` |
| **Trusted hooks file** | `~/.gemini/trusted_hooks.json` | `./.sline-dev/home/.gemini/trusted_hooks.json` | Prompted once by `agy` for the worktree hook path | `<os.tmpdir()>/sline-vitest-sandbox-*/home/.gemini/trusted_hooks.json` |
| **Quota / session cache** | `~/.gemini/tmp/` | Reads `~/.gemini/tmp/` (for realistic live preview) | Reads `~/.gemini/tmp/` (real live quota) | `<os.tmpdir()>/sline-vitest-sandbox-*/cache/` |
| **Touches stable user files?** | Yes (intended) | **No** (even when pressing `[S]` or saving presets) | **No** (only `./.gemini/settings.json` in this folder) | **No** (auto-cleaned on worker exit) |

---

## 2. The Exact Mechanism (5 Environment Variables)

There is no hidden magic. Every filesystem helper in `sline` checks an explicit environment variable before falling back to `os.homedir()` (`~`) or `process.cwd()`:

| Env Variable | Fallback When Unset | Where It Is Read |
|---|---|---|
| `SLINE_CONFIG_PATH` | `~/.config/sline/config.json` | `packages/core/src/config/loader.ts` (`getConfigPath`) |
| `SLINE_HOME_DIR` | `os.homedir()` (`~`) | `packages/sline/src/adapters/antigravity.ts`, `packages/sline/src/adapters/trusted-hooks.ts`, `packages/sline/src/cli/commands/doctor.ts` |
| `SLINE_WORKSPACE_DIR` | `process.cwd()` (if `homeDir` option omitted) | `packages/sline/src/adapters/antigravity.ts`, `packages/sline/src/adapters/trusted-hooks.ts` |
| `SLINE_CACHE_DIR` | `~/.gemini/tmp` | `packages/sline/src/hook/cache.ts` |
| `SLINE_QUOTA_CACHE_PATH` | `<SLINE_CACHE_DIR>/real_quota_cache.json` | `packages/sline/src/hook/cache.ts` |

### Why each command is safe

1. **`pnpm dev:tui`** (`scripts/dev.mjs`) spawns `node packages/sline/dist/index.js dashboard` with:
   - `SLINE_CONFIG_PATH=./.sline-dev/config.json`
   - `SLINE_HOME_DIR=./.sline-dev/home`
   - `SLINE_WORKSPACE_DIR=./.sline-dev/workspace`
   Because these variables apply **only to that child process**, pressing `[S]` (Save) or creating/editing/deleting presets inside the dev TUI writes exclusively inside `./.sline-dev/` (which is gitignored).

2. **`pnpm dev:agy` / `pnpm dev:hook`** (`scripts/dev.mjs`) creates `./.sline-dev/hook.mjs` (which sets `SLINE_CONFIG_PATH` to `./.sline-dev/config.json` and runs the worktree's `packages/sline/dist/sline-render.mjs`) and `./.sline-dev/agy-settings.json`. Because `agy` reads `~/.gemini/antigravity-cli/settings.json` globally (and ignores project-local `.gemini/settings.json` for `statusLine`), `pnpm dev:agy` launches `agy --settings ./.sline-dev/agy-settings.json` — `agy`'s built-in session-only flag that **never saves** to your global `~/.gemini/antigravity-cli/settings.json`. Every other `agy` terminal keeps running your stable global hook and `~/.config/sline/config.json`.

3. **`pnpm test`** (`vitest.config.ts` → `tests/vitest-setup.ts`) runs a global setup script in every test worker before any test executes. It creates a unique temp directory under `os.tmpdir()` and redirects `SLINE_CONFIG_PATH`, `SLINE_HOME_DIR`, `SLINE_WORKSPACE_DIR`, and `SLINE_CACHE_DIR` into it, then deletes the sandbox when the worker exits.

4. **`pnpm build`** only compiles TypeScript/bundles into `packages/*/dist/`. It never writes config files, hooks, or `.gemini/settings.json`.

---

## 3. What NEVER to Run During Development

Avoid these pitfalls while testing an unreleased branch — they affect your **stable user environment**:

- **Never check out WIP/preview branches in the main repo checkout** if your global `sline` command is linked (`npm link` / `pnpm link --global`) to `<main-repo>/packages/sline/bin/sline.js`. Building a preview branch in the main checkout overwrites the `dist/` that global `sline` runs (and saving from global `sline` will then deploy that preview build to `~/.gemini/antigravity-cli/hooks/sline-render.mjs`). Keep the main checkout on `master` and always use a separate worktree (e.g., `.worktrees/<name>`) for development and previewing.
- **Never run** `sline` (globally installed binary), `sline init`, or `node packages/sline/dist/index.js dashboard` (without `SLINE_CONFIG_PATH` + `SLINE_HOME_DIR` + `SLINE_WORKSPACE_DIR`) to test unreleased code.

If you ever need to run a one-off CLI command against a worktree build safely, pass the env vars explicitly:

```bash
SLINE_CONFIG_PATH=$PWD/.sline-dev/config.json \
SLINE_HOME_DIR=$PWD/.sline-dev/home \
SLINE_WORKSPACE_DIR=$PWD/.sline-dev/workspace \
node packages/sline/dist/index.js <command>
```

---

## 4. Quick Verification / Troubleshooting

- **Check that dev state is local:** Look inside `./.sline-dev/` — your dev config and sandboxed `.gemini/` files live there, and deleting `.sline-dev/` resets your dev sandbox cleanly without affecting your stable config.
- **Check your stable user files:**
  - Config: `~/.config/sline/config.json`
  - Hook script: `~/.gemini/antigravity-cli/hooks/sline-render.mjs`
- **Paseo worktree scripts:** `paseo.json` defines `preview-tui`, `preview-hook`, and `verify` so you can launch isolated previews directly from any Paseo workspace tab without hunting for `~/.paseo/worktrees/...` paths.
