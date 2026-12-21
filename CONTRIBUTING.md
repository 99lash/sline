# Contributing to sline

Thank you for your interest in contributing to `sline`. We aim to provide clear, low-friction contribution pathways so you can pick up a task, implement it, test it, and submit a verified Pull Request in under 20 to 30 minutes.

---

## Table of Contents
- [1. Prerequisites and Setup](#1-prerequisites-and-setup)
- [2. Quick Contribution Paths](#2-quick-contribution-paths)
  - [Path A: Adding a Theme (~10-15 min)](#path-a-adding-a-theme-10-15-min)
  - [Path B: Adding Localization (~15-20 min)](#path-b-adding-localization-15-20-min)
  - [Path C: Adding a Widget (~20-30 min)](#path-c-adding-a-widget-20-30-min)
- [3. Developer Scripts and Tooling](#3-developer-scripts-and-tooling)
- [4. Pull Request Quality Gates](#4-pull-request-quality-gates)
- [5. Licensing and Governance](#5-licensing-and-governance)

---

## 1. Prerequisites and Setup

`sline` is managed as a `pnpm` monorepo. Verify that your system has the required tooling:

| Tool | Minimum Version | Command to Verify |
|---|---|---|
| Node.js | `>= 18.0.0` (LTS recommended) | `node -v` |
| pnpm | `>= 9.0.0` | `pnpm -v` |
| Git | `>= 2.30.0` | `git --version` |

### Setup Commands

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/sline.git
cd sline

# 2. Create a branch
git checkout -b feat/my-contribution

# 3. Install dependencies
pnpm install

# 4. Build packages
pnpm build
```

---

## 2. Quick Contribution Paths

The repository is modularized to support isolated extension without requiring deep context across the entire codebase.

### Path A: Adding a Theme (~10-15 min)

1. Create a theme definition in `packages/core/src/themes/<theme-id>.ts`:
   ```ts
   import type { ThemeDefinition } from '../types';

   export const myTheme: ThemeDefinition = {
     id: 'my-theme',
     name: 'My Theme',
     colors: {
       primary: '#57caff',
       accent: '#ff7daf',
       success: '#5cdb6d',
       warning: '#ffd427',
       danger: '#fe4450',
       bg: '#1a1a24',
       text: '#ffffff',
       subtle: '#626880'
     }
   };
   ```
2. Export and register the theme in `packages/core/src/themes/index.ts`.
3. Verify changes with `pnpm test` and preview with `pnpm dev:tui`.

---

### Path B: Adding Localization (~15-20 min)

1. Copy `packages/core/locales/en.json` to `packages/core/locales/<lang-code>.json` (e.g., `es.json`, `fr.json`, `tl.json`).
2. Translate values while preserving placeholder tokens (`{model}`, `{count}`, `{percent}`, `{time}`).
3. Register the locale in `packages/core/src/i18n/index.ts`.
4. Verify with `pnpm test`.

---

### Path C: Adding a Widget (~20-30 min)

1. Create a widget definition in `packages/core/src/widgets/<widget-id>.ts`:
   ```ts
   import type { Widget, RenderContext, FormattedBadge } from '../types';

   export const batteryWidget: Widget = {
     id: 'battery-status',
     name: 'Battery Level',
     category: 'system',
     description: 'Displays battery percentage and charging state',
     render(ctx: RenderContext): FormattedBadge {
       return {
         text: '85%',
         color: ctx.theme.colors.success
       };
     }
   };
   ```
2. Register the widget in `packages/core/src/widgets/index.ts`.
3. Verify with `pnpm test:render` and `pnpm test`.

---

## 3. Developer Scripts and Tooling

| Command | Action | Purpose |
|---|---|---|
| `pnpm build` | Builds all workspace packages | Compiles `packages/*` `dist/` outputs only (does not touch global config or hooks) |
| `pnpm dev:tui` | Starts worktree-isolated TUI | Runs `packages/sline/dist/index.js dashboard` with `SLINE_CONFIG_PATH=./.sline-dev/config.json` |
| `pnpm dev:hook` | Links worktree-local `agy` hook | Writes `./.sline-dev/hook.mjs` and updates `./.gemini/settings.json` for local `agy` preview |
| `pnpm test:render` | Runs hook simulator | Test ANSI rendering against mock JSON payloads |
| `pnpm typecheck` | `tsc --noEmit` | Check TypeScript types across packages |
| `pnpm lint` | Linter check | Verify code formatting and linting rules |
| `pnpm test` | Vitest runner | Run test suites |
| `pnpm dev:site` | Astro docs server | Local documentation site preview |

### Isolated Worktree & Local Development

When testing a feature branch or git worktree, do **not** run global `sline` or `sline init`, because both read and write your live `~/.config/sline/config.json` (and `sline init` overwrites `~/.gemini/antigravity-cli/hooks/sline-render.mjs`).

Instead, run from inside your clone or worktree directory:

```bash
# 1. Build this worktree's dist/ only
pnpm build

# 2. Launch the TUI isolated to ./.sline-dev/config.json
pnpm dev:tui

# 3. (Optional) Preview the real agy footer for this worktree
pnpm dev:hook
agy
```

- `pnpm dev:tui` isolates **both** config and hook sync by setting `SLINE_CONFIG_PATH=./.sline-dev/config.json`, `SLINE_HOME_DIR=./.sline-dev/home`, and `SLINE_WORKSPACE_DIR=./.sline-dev/workspace`. Pressing `[S]` or saving a preset inside `pnpm dev:tui` never touches `~/.config/sline/config.json`, `~/.gemini/antigravity-cli/hooks/*`, `~/.gemini/settings.json`, or `./.gemini/settings.json`.
- `pnpm dev:hook` generates `./.sline-dev/hook.mjs` and updates `statusLine` in `./.gemini/settings.json` (preserving any existing keys). Opening `agy` inside that directory renders this branch's build and `./.sline-dev/config.json`; opening `agy` anywhere else keeps using your stable global setup. The first time `agy` sees a new worktree hook path, it may prompt once to trust it.
- `pnpm test` automatically loads `tests/vitest-setup.ts`, which redirects `SLINE_CONFIG_PATH`, `SLINE_HOME_DIR`, `SLINE_WORKSPACE_DIR`, and `SLINE_CACHE_DIR` into a temporary sandbox directory under `os.tmpdir()` so test runs can never touch your real user setup.
- Both `.sline-dev/` and `.gemini/` are gitignored, so deleting a worktree cleans up all local dev state automatically.

#### How Config & Hook Isolation Works (Environment Variables)

See [docs/DEV_ISOLATION.md](docs/DEV_ISOLATION.md) for the complete side-by-side lookup table comparing **Stable User** vs. **Dev TUI** vs. **Dev Hook** vs. **Tests**, plus troubleshooting tips.

There is no hidden magic — `sline` reads five environment variables before falling back to your home directory (`~`):

| Variable | Stable User Default | Isolated Dev / Test Target | What It Controls |
|---|---|---|---|
| `SLINE_CONFIG_PATH` | `~/.config/sline/config.json` | `./.sline-dev/config.json` (or `tmpdir`) | Active widgets, theme, preset, separator, style, language |
| `SLINE_HOME_DIR` | `~` (`os.homedir()`) | `./.sline-dev/home` (or `tmpdir`) | Hook deployment (`~/.gemini/antigravity-cli/hooks/*`), global settings, and `trusted_hooks.json` |
| `SLINE_WORKSPACE_DIR` | `process.cwd()` | `./.sline-dev/workspace` (or `tmpdir`) | Tier-3 project `.gemini/settings.json` written on Save |
| `SLINE_CACHE_DIR` | `~/.gemini/tmp` | `tmpdir` (in tests) | Context/account/quota cache files |
| `SLINE_QUOTA_CACHE_PATH` | `<SLINE_CACHE_DIR>/real_quota_cache.json` | Optional per-test override | Explicit quota cache JSON path |

---

## 4. Pull Request Quality Gates

Before submitting a Pull Request, confirm that:
1. `pnpm typecheck` passes with zero errors.
2. `pnpm lint` passes without formatting violations.
3. `pnpm test` passes all test suites.
4. `pnpm build` completes cleanly.

---

## 5. Licensing and Governance

- `sline` is licensed under the [MIT License](LICENSE).
- Inbound contributions are licensed under standard MIT terms. Contributors retain copyright over their original code without requiring a Contributor License Agreement (CLA).
