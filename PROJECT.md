# Project: sline (Agentic CLI Statusline Monorepo)

## Architecture

`sline` is an open-source high-performance modular statusline manager, interactive TUI dashboard, standalone ultra-lean (<15ms) runtime hook, and documentation site for Antigravity CLI and agentic terminals.

### Two-Tier System Design
1. **Management Tier (Interactive / Configuration)**:
   - Built with TypeScript, Commander.js, React, and Ink.
   - Handles CLI commands, 3-tier settings synchronization, trusted hook registration, preset management, and the full-screen interactive TUI dashboard.
   - Executed on-demand by the user or via in-session shell escape (`!sline`), consuming exactly 0 LLM context tokens.
2. **Hook Execution Tier (Ultra-Lean Runtime)**:
   - Standalone zero-dependency ECMAScript module (`dist/sline-render.mjs`) bundled via `tsup`.
   - Executed on every user turn by Antigravity CLI / terminal prompt hooks.
   - Strict `<15ms` execution latency budget:
     - Synchronous stdin JSON parsing (50ms timeout).
     - Atomic cache snapshot read (`~/.gemini/tmp/real_quota_cache.json`).
     - Fast memoized Git status query (1000ms child timeout, 1s memoization).
     - Memory query via PPID RSS (<3ms).
     - Non-blocking detached background quota scraper (`fetch-local-quota.mjs`, `proc.unref()`).
     - TrueColor ANSI rendering with CJK visual column width formatting and smart multiline wrapping.

### Monorepo Topology (`pnpm` Workspaces)
- `packages/core` (`@sline/core` / `@antigravity-cli/statusline-core`): Configuration schemas, preset definitions, TrueColor themes, 26 standard widgets + custom command runner, CJK/East Asian width calculators, ANSI formatters, 5-language i18n engine (`en`, `zh-tw`, `ja`, `tl`, `es`). Zero external runtime dependencies.
- `packages/sline` (`@sline/cli` / `sline`): Executable binary (`bin/sline.js`), Commander.js CLI, React/Ink interactive TUI dashboard, 3-tier Antigravity settings synchronizer, trusted hook registrar, Claude Code adapter, and standalone hook bundler (`dist/sline-render.mjs`).
- `packages/site`: Documentation website (Astro Starlight / VitePress) with user guides, interactive widget gallery, theme showcase, and student workshop curriculum.

---

## Feature Inventory

| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Monorepo Workspace Config | `pnpm-workspace.yaml`, root `package.json`, `tsconfig.base.json`, scripts (`build`, `test`, `lint`, `typecheck`) | M1 | Survey |
| 2 | Config Schema & Validation | Parses and validates `~/.config/sline/config.json` adhering to Version 1 JSON Schema | M1 | Survey |
| 3 | Preset Management Engine | Predefined (`default`, `minimal`, `power-user`, `quota-tracker`) and custom presets | M1 | Survey |
| 4 | TrueColor Theming Engine | 24-bit TrueColor palettes with 4-tier percentage color grading (100-75% Blue, 74-50% Green, 49-25% Yellow, 24-0% Red) | M1 | Survey |
| 5 | Built-in Theme: Antigravity Neon | Google DeepMind Antigravity palette (`#57caff`, `#5cdb6d`, `#ffd427`, `#ff7daf`) | M1 | Survey |
| 6 | Built-in Theme: Catppuccin Mocha | Dark pastel palette (Catppuccin Mocha flavor) | M1 | Survey |
| 7 | Built-in Theme: Tokyo Night | Tokyo Night dark developer palette | M1 | Survey |
| 8 | Built-in Theme: Nord | Arctic, north-bluish palette | M1 | Survey |
| 9 | Built-in Theme: Minimal | Monochrome / subtle terminal palette | M1 | Survey |
| 10 | Powerline & Glyph Separators | Slant (``), round (``), bullet (`•`), pipe (`│`), arrow (`▶`), ascii (`--`) | M1 | Survey |
| 11 | CJK Width Calculator | Computes 2 columns for CJK/emojis and 1 column for ASCII on ANSI-stripped text | M1 | Survey |
| 12 | Smart Multiline Wrap | Wraps badges cleanly without truncating or color bleeding across rows | M1 | Survey |
| 13 | i18n Localization Engine | Localization loader with placeholder interpolation and English fallback | M1 | Survey |
| 14 | Locale: English (`en` / `us`) | Standard English localization dictionary | M1 | Survey |
| 15 | Locale: Traditional Chinese (`zh-tw`) | 繁體中文 localization dictionary | M1 | Survey |
| 16 | Locale: Japanese (`ja` / `jp`) | 日本語 localization dictionary | M1 | Survey |
| 17 | Locale: Tagalog (`tl`) | Tagalog localization dictionary | M1 | Survey |
| 18 | Locale: Spanish (`es`) | Español localization dictionary | M1 | Survey |
| 19 | Standard Widget: `model-name` | Active AI model name with vendor-specific colors | M1 | Survey |
| 20 | Standard Widget: `quota` | 5-hour available quota percentage with 4-stage color grading | M1 | Survey |
| 21 | Standard Widget: `quota-reset-countdown` | Human-readable countdown until quota reset (e.g. `2h 15m`) | M1 | Survey |
| 22 | Standard Widget: `quota-weekly` | Weekly quota pool percentage (`gemini` / `3p`) | M1 | Survey |
| 23 | Standard Widget: `quota-weekly-countdown` | Countdown until weekly quota bucket resets | M1 | Survey |
| 24 | Standard Widget: `context-used` | Session context window consumption percentage | M1 | Survey |
| 25 | Standard Widget: `token-count` | Input/output tokens ratio with `k` and `M` formatting | M1 | Survey |
| 26 | Standard Widget: `git-branch` | Active Git branch name | M1 | Survey |
| 27 | Standard Widget: `vcs-dirty` | Clean/dirty status indicator (`✓ clean`, `✗ dirty`) | M1 | Survey |
| 28 | Standard Widget: `vcs-type` | VCS type indicator (`git`, `jj`, `fig`) | M1 | Survey |
| 29 | Standard Widget: `memory-usage` | RSS memory consumption of parent CLI process | M1 | Survey |
| 30 | Standard Widget: `agent-state` | Agent state badge (`idle`, `thinking`, `working`, `tool_use`) | M1 | Survey |
| 31 | Standard Widget: `agent-profile` | Active agent persona profile badge | M1 | Survey |
| 32 | Standard Widget: `sandbox-status` | Sandbox state badge (`off`, `on (net)`, `on (no-net)`) | M1 | Survey |
| 33 | Standard Widget: `tool-confirmation` | Tool confirmation pending status badge | M1 | Survey |
| 34 | Standard Widget: `pending-input` | Queued user inputs count badge | M1 | Survey |
| 35 | Standard Widget: `background-tasks` | Active background tasks count badge | M1 | Survey |
| 36 | Standard Widget: `subagents` | Active subagents count badge (filtered by liveness) | M1 | Survey |
| 37 | Standard Widget: `artifacts` | Cumulative session artifacts count badge | M1 | Survey |
| 38 | Standard Widget: `account-email` | Authenticated account email badge | M1 | Survey |
| 39 | Standard Widget: `plan-tier` | Subscription plan tier badge (Pro, Ultra, Free) | M1 | Survey |
| 40 | Standard Widget: `project-path` | Workspace folder basename badge | M1 | Survey |
| 41 | Standard Widget: `project-full-path` | Full workspace directory path badge | M1 | Survey |
| 42 | Standard Widget: `cli-version` | Antigravity CLI version badge | M1 | Survey |
| 43 | Standard Widget: `conversation-id` | Truncated 8-char conversation ID badge | M1 | Survey |
| 44 | Standard Widget: `mode` | Execution mode badge (`Plan`, `Accept-Edits`, `Default`) | M1 | Survey |
| 45 | Special Segment: `n` / `newline` | Hard line break segment | M1 | Survey |
| 46 | Custom Command Widget | Executes custom shell command and formats stdout | M1 | Survey |
| 47 | Standalone Fast Hook: `sline-render.mjs` | Zero-dependency standalone ESM script executing in <15ms | M2 | Survey |
| 48 | Synchronous Stdin Stream Reader | 50ms timeout stdin JSON ingestion | M2 | Survey |
| 49 | Atomic Cache Snapshot Reader | Safe read of `real_quota_cache.json` with BOM stripping | M2 | Survey |
| 50 | Detached Background Worker Trigger | `proc.unref()` spawn of `fetch-local-quota.mjs` when cache > 30s | M2 | Survey |
| 51 | Fallback Degradation Mode | Outputs clean shortcut bar if config is missing/corrupted | M2 | Survey |
| 52 | Quota Background Scraper | Language server process & port discovery via Connect RPC | M2 | Survey |
| 53 | Port & CSRF Extraction | Scrapes `--csrf_token` and listening ports via `lsof`/`netstat` | M2 | Survey |
| 54 | Connect RPC: `GetUserStatus` | Calls `LanguageServerService/GetUserStatus` | M2 | Survey |
| 55 | Connect RPC: `RetrieveUserQuotaSummary` | Calls `LanguageServerService/RetrieveUserQuotaSummary` | M2 | Survey |
| 56 | Weekly Bucket Parser | Parses weekly `gemini`/`3p` quota pools | M2 | Survey |
| 57 | Atomic Cache Writer | `.tmp` file write + `renameSync` with BOM prevention | M2 | Survey |
| 58 | Fast Memoized Git Query | 1000ms child timeout, 1s memoization for git branch/dirty | M2 | Survey |
| 59 | Platform RSS Memory Query | Unix `ps -o rss=` / Windows CIM query (<3ms) | M2 | Survey |
| 60 | Hook Sub-15ms Latency Guarantee | Strict latency budget verification on every turn | M2 | Survey |
| 61 | CLI Command: `sline preset list` | Lists all built-in and user presets | M3 | Survey |
| 62 | CLI Command: `sline preset use <name>` | Activates preset and synchronizes settings | M3 | Survey |
| 63 | CLI Command: `sline preset create <name>`| Creates new named preset from current state | M3 | Survey |
| 64 | CLI Command: `sline preset export <name>`| Exports preset to external JSON file | M3 | Survey |
| 65 | CLI Command: `sline preset import <path>`| Imports preset JSON into local config | M3 | Survey |
| 66 | CLI Command: `sline widget list` | Lists widgets with enabled status | M3 | Survey |
| 67 | CLI Command: `sline widget enable <ids...>`| Enables specified widgets | M3 | Survey |
| 68 | CLI Command: `sline widget disable <ids...>`| Disables specified widgets | M3 | Survey |
| 69 | CLI Command: `sline widget reorder <ids...>`| Sets explicit display order of widgets | M3 | Survey |
| 70 | CLI Command: `sline theme [name]` | Lists or applies color themes | M3 | Survey |
| 71 | CLI Command: `sline lang <code>` | Sets active UI and statusline language | M3 | Survey |
| 72 | CLI Command: `sline init [--yes]` | Headless scripted initialization | M3 | Survey |
| 73 | CLI Command: `sline doctor` | Diagnostic health checks & latency benchmark | M3 | Survey |
| 74 | CLI Command: `sline preview` | Instant statusline rendering preview | M3 | Survey |
| 75 | 3-Tier Antigravity Settings Syncer | Syncs global, user, and workspace `settings.json` | M3 | Survey |
| 76 | Trusted Hooks Manager | Normalizes and registers paths in `trusted_hooks.json` | M3 | Survey |
| 77 | Claude Code Adapter | Statusline settings adapter for Claude Code | M3 | Survey |
| 78 | Full-Screen TUI Dashboard | Jules / gh-dash aesthetic dashboard using React / Ink | M4 | Survey |
| 79 | Live Statusline Preview Panel | Reactive ANSI preview box updating in real-time | M4 | Survey |
| 80 | Active Widgets Panel | Interactive checklist with toggle and reordering | M4 | Survey |
| 81 | Widget & Theme Inspector Panel | Detailed properties card for selected item/theme | M4 | Survey |
| 82 | First-Time Onboarding Wizard | 5-step guided wizard for new setups | M4 | Survey |
| 83 | In-Session Shell Escape (`!sline`) | 0-token in-session execution escape | M4 | Survey |
| 84 | TUI Keybindings Engine | Keyboard navigation, space toggle, shift-arrow reorder | M4 | Survey |
| 85 | Mock TUI Dev Runner | `pnpm dev:tui` interactive development console | M4 | Survey |
| 86 | Documentation Site (`packages/site`) | Modern Astro Starlight documentation website | M5 | Survey |
| 87 | Getting Started & Installation Guide | Comprehensive setup and usage guide | M5 | Survey |
| 88 | Customization & Widget API Guide | Schema, custom command widgets, separators | M5 | Survey |
| 89 | Architecture Internals Documentation | Two-tier architecture, <15ms latency design | M5 | Survey |
| 90 | Student Workshop Curriculum | 20-30 min extension paths (Theme, Locale, Widget) | M5 | Survey |
| 91 | Open-Source Governance & Contribution Docs| `CONTRIBUTING.md`, `ARCHITECTURE.md`, templates | M5 | Survey |
| 92 | E2E Opaque-Box Test Suite | Comprehensive Tier 1-4 test suite | M6 | Survey |
| 93 | Adversarial Coverage Hardening (Tier 5) | White-box stress tests, edge cases, mutation testing | M6 | Survey |
| 94 | Forensic Integrity Audit | Systematic integrity verification (zero cheating) | M6 | Survey |

---

## Milestones

| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| E2E | E2E Testing Track | Test infra (`TEST_INFRA.md`), runner harness, Tier 1-4 test suites (540 tests), published `TEST_READY.md` | none | DONE |
| M1 | Monorepo & Core Package | `pnpm-workspace.yaml`, root tooling, `packages/core` (schemas, presets, themes, 26 widgets, formatters, i18n), 112 Vitest unit tests | none | DONE |
| M2 | Standalone Hook Runtime | `packages/sline/src/hook/`, bundled `sline-render.mjs`, `fetch-local-quota.mjs`, cache reader/writer, memoized git, sub-15ms benchmarks | M1 | DONE |
| M3 | CLI & Terminal Adapters | `packages/sline/src/cli/`, Commander.js commands, 3-tier settings syncer, `trusted_hooks.json` manager, Claude adapter | M1, M2 | DONE |
| M4 | Interactive TUI Dashboard | `packages/sline/src/tui/`, React / Ink dashboard, live preview, widget checklist/reordering, onboarding wizard, `!sline` escape | M1, M3 | DONE |
| M5 | Documentation & Workshop | `packages/site` (Astro Starlight), user guides, customization APIs, student workshop curriculum, repo doc synchronization | M1, M3 | DONE |
| M6 | Final Integration & Audit | Pass 100% E2E test suite (Tiers 1-4), Tier 5 adversarial hardening, forensic integrity audit verification | E2E, M1-M5 | DONE |

---

## Interface Contracts

### 1. Core Configuration (`~/.config/sline/config.json`)
- Interface: `SlineConfig` in `@sline/core`.
- Fields: `version` (number), `activePreset` (string), `language` (`'en'` | `'zh-tw'` | `'ja'` | `'tl'` | `'es'`), `theme` (string), `separator` (`'slant'` | `'round'` | `'bullet'` | `'pipe'` | `'arrow'` | `'ascii'`), `wrapping` (`{ mode, fallbackWidth }`), `widgets` (`WidgetConfig[]`), `presets` (`Record<string, PresetDefinition>`).

### 2. Standalone Fast Hook Runtime (`dist/sline-render.mjs`)
- Input: JSON payload over `process.stdin` (timeout: 50ms).
- Output: ANSI-formatted statusline string on `process.stdout`.
- Exit Code: 0 on all scenarios (falls back to shortcut prompt on error).
- Latency Budget: `< 15ms` guaranteed.

### 3. Background Quota Scraper (`fetch-local-quota.mjs`)
- Spawn Mode: Detached child process `proc.unref()`, `{ windowsHide: true, stdio: 'ignore' }`.
- Output: Atomic write to `~/.gemini/tmp/real_quota_cache.json` (BOM-free UTF-8 via `.tmp` rename).

### 4. 3-Tier Antigravity Settings Precedence
- Tier 1: `~/.gemini/antigravity-cli/settings.json` (CLI global).
- Tier 2: `~/.gemini/settings.json` (User global).
- Tier 3: `<workspace>/.gemini/settings.json` (Workspace local).
- Security: Registration in `~/.gemini/trusted_hooks.json` under workspace path, `$HOME`, and `"*"`.

---

## Code Layout

```text
/home/ash/Documents/projects/sline/
├── pnpm-workspace.yaml
├── package.json
├── tsconfig.base.json
├── packages/
│   ├── core/                          # @sline/core (@antigravity-cli/statusline-core)
│   │   ├── src/
│   │   │   ├── config/                # schema.ts, defaults.ts, presets.ts, validator.ts
│   │   │   ├── widgets/               # index.ts, registry.ts, standard/*.ts, command.ts
│   │   │   ├── themes/                # index.ts, definitions.ts (neon, catppuccin, tokyo, nord, minimal)
│   │   │   ├── formatters/            # ansi.ts, cjk-width.ts, wrap.ts, separators.ts
│   │   │   ├── i18n/                  # index.ts, loader.ts
│   │   │   └── types/                 # config.ts, widget.ts, theme.ts, context.ts
│   │   ├── locales/                   # en.json, zh-tw.json, ja.json, tl.json, es.json
│   │   ├── tests/                     # unit tests for schemas, widgets, formatters, i18n
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── sline/                         # sline CLI, TUI, Adapters & Standalone Hook
│   │   ├── bin/
│   │   │   └── sline.js               # CLI binary executable
│   │   ├── src/
│   │   │   ├── cli/                   # index.ts, commands/*.ts (preset, widget, theme, lang, doctor, preview, init)
│   │   │   ├── tui/                   # index.tsx, App.tsx, components/*.tsx (Dashboard, Preview, Widgets, Inspector, Wizard)
│   │   │   ├── adapters/              # antigravity.ts, trusted-hooks.ts, claude.ts
│   │   │   ├── hook/                  # render.ts, scraper.ts, stdin.ts, cache.ts, git.ts, memory.ts
│   │   │   └── index.ts
│   │   ├── dist/                      # index.js (CLI/TUI), sline-render.mjs (Zero-dep Hook)
│   │   ├── tests/                     # cli tests, hook latency tests, adapter tests
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── tsup.config.ts
│   └── site/                          # Astro Starlight / VitePress Documentation Site
│       ├── src/
│       ├── public/
│       ├── package.json
│       └── astro.config.mjs
├── tests/                             # E2E test suites (Tiers 1-4 & Tier 5 Adversarial)
├── docs/                              # ARCHITECTURE.md, specs, workshop guides
├── ORIGINAL_REQUEST.md
├── PROJECT.md
└── TEST_READY.md                      # Published when E2E test suite is complete
```
