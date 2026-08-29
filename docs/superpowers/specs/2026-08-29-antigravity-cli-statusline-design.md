# `sline` (Agentic CLI Statusline) - Architecture & Design Specification

- **Date**: 2026-08-29
- **Target Release / Educational Milestone**: CS Course / Workshop (Early 2027) & Open-Source Community
- **Monorepo Workspace Engine**: `pnpm` (`pnpm-workspace.yaml`)
- **CLI / Binary Name**: `sline`
- **Supported AI Terminals**: Antigravity CLI (`agy`) [Primary], Claude Code [Adapter Ready]

---

## 1. Executive Summary & Goals

`sline` is a standalone, developer-friendly Command-Line Interface (CLI), Terminal User Interface (TUI), and Documentation Ecosystem designed to configure, customize, and manage statusline footers for Agentic AI Terminals (starting with Google Antigravity CLI and architected with adapters for Claude Code).

### Key Objectives
1. **Zero AI Token Waste**: Configuration, theming, and element management are handled entirely locally via interactive TUI (`sline` / `!sline`) or single CLI commands, eliminating the need to consume AI context window tokens.
2. **Dual Management Interface**:
   - **`gh` CLI style**: Instant, scriptable single commands for direct terminal manipulation (e.g., `sline widget enable git-branch`).
   - **`gh-dash` / Jules CLI style**: Full-screen interactive TUI dashboard with live statusline preview, drag/reorder controls, and preset management.
3. **Two-Tier High-Performance Architecture**:
   - **Management Tier**: Rich React / Ink + Commander.js application for interactive configuration.
   - **Hook Execution Tier**: An ultra-lean, pre-compiled zero-dependency ES module hook deployed directly to Antigravity's hook directory (`~/.gemini/antigravity-cli/hooks/sline-render.mjs`), executing in `<15ms` on every keystroke/turn without loading heavy React/TUI dependencies.
4. **Jules CLI Aesthetic + Antigravity Palette**:
   - Structured card panels, rounded borders, clear breadcrumbs, and Google DeepMind Antigravity signature neon accents (`#57caff`, `#5cdb6d`, `#ffd427`, `#ff7daf`).
5. **Modern pnpm Monorepo with Integrated Documentation Site**:
   - Monorepo containing the core engine, CLI/TUI distribution package, and an official documentation website (`packages/site` inspired by `https://antigravity.google/docs`).
6. **Student-Friendly Open-Source Architecture**:
   - Written in modern TypeScript, bundled with `tsup`/`esbuild`. Modularized so university CS students can contribute new themes, language translations, and custom widgets in under 30 minutes.

---

## 2. Monorepo Workspace Structure

```
sline/
├── pnpm-workspace.yaml            # pnpm workspace definition
├── package.json                   # Root scripts (build, test, lint, dev)
├── turbo.json (optional)          # Build caching and task orchestration
├── packages/
│   ├── core/                      # Shared business logic, schemas, themes, widgets, i18n
│   │   ├── src/
│   │   │   ├── config/            # Schema, validation, preset defaults
│   │   │   ├── widgets/           # Standard widgets (model, quota, git, memory, custom)
│   │   │   ├── themes/            # TrueColor palette definitions (Antigravity Neon, Catppuccin, etc.)
│   │   │   ├── i18n/              # Localization engine & loader
│   │   │   └── formatters/        # CJK width calculator, ANSI helpers, Powerline glyphs
│   │   ├── locales/               # Translation files (en.json, zh-tw.json, ja.json, tl.json, es.json)
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── sline/                     # Primary distribution package (CLI + TUI + Hook deployer)
│   │   ├── bin/
│   │   │   └── sline.js           # CLI binary entry point
│   │   ├── src/
│   │   │   ├── cli/               # Commander.js commands (preset, widget, theme, lang, doctor)
│   │   │   ├── tui/               # Ink / React UI (Dashboard, Onboarding, LivePreview, Inspector)
│   │   │   ├── adapters/          # Terminal adapters (Antigravity 3-tier syncer, Claude adapter)
│   │   │   └── hook/              # Standalone hook source (compiled to sline-render.mjs)
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── tsup.config.ts         # Pre-bundles hook into standalone zero-dep .mjs
│   └── site/                      # Official Documentation Website (Astro Starlight / Nextra)
│       ├── src/                   # Getting started, customization guides, widget API, showcase
│       ├── public/                # Screenshots, demos, brand assets
│       ├── package.json
│       └── astro.config.mjs
├── docs/                          # Architecture specs & contributor guides
│   ├── superpowers/specs/         # Design specifications
│   ├── CONTRIBUTING.md            # Student contribution guide
│   └── ARCHITECTURE.md            # Technical overview
├── .github/
│   └── workflows/
│       ├── ci.yml                 # Automated typecheck, test, and lint workflow
│       └── deploy-docs.yml        # Deploy docs site to GitHub Pages / Vercel
├── tsconfig.base.json
└── README.md
```

---

## 3. High-Level System Architecture

```mermaid
graph TD
    subgraph "User Interaction Layer"
        UserCLI["Terminal Commands (sline preset, widget, doctor)"]
        UserTUI["Interactive TUI Dashboard (Ink / React)"]
        InSessionEscape["In-Session Shell Escape: !sline (0-Token Local Execution)"]
        DocsSite["Documentation & Showcase Site (packages/site)"]
    end

    subgraph "packages/core"
        ConfigManager["Config Manager (~/.config/sline/config.json)"]
        PresetManager["Preset Manager (Local Presets + Export/Import)"]
        I18nEngine["i18n Localization Engine (en, zh-tw, ja, tl, es)"]
        WidgetEngine["Widget Definitions & Custom Command Runner"]
        ThemeEngine["TrueColor Theme & Powerline Glyphs Engine"]
    end

    subgraph "packages/sline (CLI & Adapters)"
        CLIParser["Commander.js CLI Router"]
        AGYAdapter["Antigravity Adapter (3-Tier Settings, Trusted Hooks, Quota Scraper)"]
        ClaudeAdapter["Claude Code Adapter (Statusline Settings Adapter)"]
    end

    subgraph "Antigravity CLI Runtime Environment"
        AGYSettings["~/.gemini/antigravity-cli/settings.json\n~/.gemini/settings.json\n<workspace>/.gemini/settings.json"]
        TrustedHooks["~/.gemini/trusted_hooks.json"]
        FastHook["~/.gemini/antigravity-cli/hooks/sline-render.mjs\n(Zero-Dependency, <15ms Execution)"]
        BgQuotaWorker["~/.gemini/antigravity-cli/hooks/fetch-local-quota.mjs\n(Detached Async Worker)"]
        QuotaCache["~/.gemini/tmp/real_quota_cache.json"]
    end

    UserCLI --> CLIParser
    UserTUI --> ConfigManager
    InSessionEscape --> UserTUI
    CLIParser --> ConfigManager
    ConfigManager --> AGYAdapter
    ConfigManager --> ClaudeAdapter
    PresetManager --> ConfigManager
    AGYAdapter --> AGYSettings
    AGYAdapter --> TrustedHooks
    AGYAdapter --> FastHook
    
    FastHook -. reads .-> QuotaCache
    FastHook -. triggers if stale .-> BgQuotaWorker
    BgQuotaWorker -. updates .-> QuotaCache
```

---

## 4. User Flows & Experiences

### 4.1 First-Time User Experience (Onboarding Flow)
When a user runs `sline` without prior setup:
1. **Welcome Screen**: Clean Jules-style bordered card with Antigravity logo.
2. **Language Selection**: Choose interface language (`en`, `zh-tw`, `ja`, `tl`, `es`, etc.).
3. **Preset / Elements Selection**:
   - Option to pick a starter preset (`Standard`, `Minimalist`, `Power User`, `Quota Tracker`).
   - Or customize elements via interactive checklist.
4. **Theme Selection**:
   - Auto-detect terminal color capabilities (TrueColor / 256-color) and background.
   - Choose default theme (Antigravity Neon, Catppuccin, Tokyo Night, Nord, etc.).
5. **Auto-Deployment & Migration**:
   - Detects if legacy hooks exist (e.g. `AndyAWD/antigravity-cli-statusline`) and offers automatic backup/migration.
   - Compiles and writes zero-dependency hook to `~/.gemini/antigravity-cli/hooks/sline-render.mjs`.
   - Updates 3-tier `settings.json` and `trusted_hooks.json`.

### 4.2 Interactive TUI Dashboard (`gh-dash` / Jules Style)
Running `sline` (or `sline dashboard`):

```
╭──────────────────────────────────────────────────────────────────────────╮
│ 🌌 Antigravity Statusline Manager (sline) v1.0.0              [Preset: dev]│
├──────────────────────────────────────────────────────────────────────────┤
│ ❯ LIVE STATUSLINE PREVIEW:                                               │
│ [ ⚡ Claude 3.7 Sonnet ] ── [ 🟢 Quota: 86% (2h 15m) ] ── [ 🌿 main* ] ──  │
╰──────────────────────────────────────────────────────────────────────────╯
╭─ Active Widgets ────────────────────╮╭─ Widget / Theme Inspector ────────╮
│ [✓] 1. 🤖 model-name                ││ Selected: 🤖 model-name           │
│ [✓] 2. 📊 quota                     ││ Display Name: Model Badge         │
│ [✓] 3. ⏳ quota-reset-countdown      ││ Color: Auto (Vendor Accent)       │
│ [✓] 4. 🌿 git-branch                ││ Show Icon: [Yes]                  │
│ [✓] 5. ⚠️ vcs-dirty                 │├───────────────────────────────────┤
│ [✓] 6. 🧠 memory-usage              ││ Global Theme: Antigravity Neon    │
│ [ ] 7. 📦 artifacts                 ││ Separator: Slanted Powerline ()  │
│ [ ] 8. ⚡ custom-battery (Script)    ││ Multi-line Wrap: Auto (80 cols)   │
╰─────────────────────────────────────╯╰───────────────────────────────────╯
  [Space] Toggle  [Shift+↑/↓] Reorder  [Tab] Switch Pane  [P] Presets  [S] Save  [Q] Quit
```

### 4.3 In-Session AGY Execution (100% Zero-Token via `!sline`)
Users working inside an active Antigravity CLI session can manage their statusline without switching terminal tabs or wasting AI tokens:
- **Zero-Token Native Shell Escape (`!sline`)**:
  - Typing `!sline` directly inside the `agy` prompt invokes the CLI's native shell escape.
  - It intercepts the input locally, suspends the chat prompt, launches the interactive `sline` TUI, and resumes upon exit.
  - **Token Cost**: Exactly **0 AI tokens**.

### 4.4 Single Command CLI (`gh` Style)
For rapid automation, dotfiles scripting, and quick toggles:
```bash
# Preset Management
sline preset list
sline preset use cyberpunk
sline preset create my-preset
sline preset export cyberpunk -o ./cyberpunk.json
sline preset import ./my-preset.json

# Widget Management
sline widget list
sline widget enable git-branch quota memory-usage
sline widget disable artifacts
sline widget reorder model-name quota git-branch

# Quick Theme & Language Switching
sline theme catppuccin-mocha
sline lang zh-tw

# System Health & Doctor
sline doctor
sline preview
```

---

## 5. Preset & Configuration System

### 5.1 Configuration Schema (`~/.config/sline/config.json`)
```json
{
  "$schema": "https://raw.githubusercontent.com/username/sline/main/packages/core/schema.json",
  "version": 1,
  "activePreset": "default",
  "language": "en",
  "theme": "antigravity-neon",
  "separator": "slant",
  "wrapping": {
    "mode": "smart-wrap",
    "fallbackWidth": 80
  },
  "widgets": [
    { "id": "model-name", "enabled": true },
    { "id": "quota", "enabled": true, "showResetTimer": true },
    { "id": "context-used", "enabled": true },
    { "id": "git-branch", "enabled": true },
    { "id": "vcs-dirty", "enabled": true },
    { "id": "memory-usage", "enabled": true },
    {
      "id": "custom-cmd-1",
      "enabled": false,
      "type": "command",
      "command": "node -v",
      "label": "Node",
      "color": "#5cdb6d"
    }
  ],
  "presets": {
    "minimal": {
      "theme": "minimal",
      "separator": "bullet",
      "widgets": ["model-name", "quota", "git-branch"]
    },
    "power-user": {
      "theme": "antigravity-neon",
      "separator": "slant",
      "widgets": [
        "model-name",
        "agent-state",
        "quota",
        "quota-reset-countdown",
        "context-used",
        "token-count",
        "git-branch",
        "vcs-dirty",
        "subagents",
        "background-tasks",
        "memory-usage"
      ]
    }
  }
}
```

### 5.2 AGY Settings 3-Tier Synchronization
Whenever settings or presets are applied, `sline` updates:
1. `~/.gemini/antigravity-cli/settings.json` (Priority 1)
2. `~/.gemini/settings.json` (Priority 2)
3. `<workspace>/.gemini/settings.json` (if present)
4. `~/.gemini/trusted_hooks.json` (adds exact path and `$HOME` / `%USERPROFILE%` aliases)

---

## 6. Runtime Hook Execution & Performance Guardrails

### 6.1 Latency Optimization Strategy
| Metric / Component | Execution Technique | Latency Budget |
|---|---|---|
| **JSON stdin Parse** | Synchronous streaming buffer with 50ms fallback timeout | `< 1ms` |
| **Model / Context / Cost** | Directly extracted from stdin metadata | `0ms` |
| **System Memory (RSS)** | Process PPID lookup with cached fallback | `< 3ms` |
| **Git Branch / Status** | `git rev-parse` & `git status --porcelain` with 1s memoization | `< 5ms` |
| **API Quota & Reset Time** | Read from local cache file `~/.gemini/tmp/real_quota_cache.json` | `< 1ms` |
| **Background Quota Updater** | Spawned as detached `proc.unref()` when cache > 30s old | `0ms (Async)` |
| **Smart Multiline Wrap** | ANSI-stripped column calculation (East Asian 2-width aware) | `< 1ms` |
| **Total Hook Render Time** | **Sub-15ms guaranteed** | **< 15ms** |

---

## 7. Cross-Platform Safeguards & Critical Edge Cases

### 7.1 Concurrency Across Multiple Terminals
- **Edge Case**: Multiple `agy` tabs open simultaneously.
- **Safeguard**: Atomic cache writes (writing to `.tmp` file and using `fs.renameSync`) ensure no race conditions or corrupted JSON snapshots when reading `real_quota_cache.json`.

### 7.2 Large Git Repositories (Monorepos)
- **Edge Case**: In massive git repositories, `git status --porcelain` can take >500ms.
- **Safeguard**: 1000ms hard execution timeout on git child processes with fallback to branch name only, plus 1-second in-memory/file memoization.

### 7.3 Visual Width Calculation (CJK & Emoji Glyphs)
- **Edge Case**: CJK characters (繁體中文, 日本語, 한국어) and emojis (`🤖`, `🌿`, `⏳`) are 2 terminal columns wide. Calculating length via `str.length` causes wrapping overflow and misaligned borders.
- **Safeguard**: Accurate character width calculation on ANSI-stripped strings (2 columns for CJK/emojis, 1 column for ASCII).

### 7.4 Windows UTF-8, BOM & Path Escaping
- **Edge Case**: PowerShell/Windows file writing may introduce UTF-8 BOM (`\uFEFF`) or unescaped backslashes.
- **Safeguard**: All file reads strip `\uFEFF` before `JSON.parse()`. File writes enforce UTF-8 without BOM. Registers both `/` and `\` path variants in `trusted_hooks.json` to prevent security prompts.

### 7.5 Diagnostics & Self-Healing (`sline doctor`)
- Automated command testing hook syntax, execution latency in milliseconds, 3-tier settings consistency, Git PATH availability, and `trusted_hooks.json` registrations.

---

## 8. Open-Source & Student Contribution Architecture

To make `sline` an engaging open-source project for students in the 2027 CS Workshop ("Seminars & Workshops in IT Trends"):

### 8.1 "Good First Issue" Extension Points
1. **Adding a New Theme** (`packages/core/src/themes/`):
   - Simply define a TrueColor palette object (e.g. `synthwave.ts`, `rose-pine.ts`, `dracula.ts`).
2. **Adding a New Language** (`packages/core/locales/`):
   - Duplicate `en.json` to `tl.json` (Tagalog), `es.json` (Spanish), `ja.json` (Japanese), etc.
3. **Adding a Custom Widget** (`packages/core/src/widgets/`):
   - Implement the standard TypeScript `Widget` interface:
   ```ts
   export interface Widget {
     id: string;
     name: string;
     category: 'ai' | 'vcs' | 'system' | 'custom';
     render: (ctx: RenderContext) => FormattedBadge;
   }
   ```

### 8.2 Developer Ergonomics & Tooling
- **`pnpm dev:tui`**: Launches the Ink TUI dashboard with simulated AGY metadata for live development without needing Antigravity installed.
- **`pnpm test:render`**: Simulates the hook runner against sample JSON payloads to preview ANSI output directly in the terminal.
- **Automated CI**: GitHub Actions running `pnpm typecheck`, `pnpm test` (Vitest), and `pnpm lint` (Biome) on all Pull Requests.

---

## 9. Implementation Roadmap

1. **Step 1: Monorepo Foundation & Core Package**: Initialize `pnpm-workspace.yaml`, setup `packages/core` (types, schemas, themes, locales, widget interfaces).
2. **Step 2: Standalone Fast Hook**: Implement TypeScript hook templates in `packages/sline/src/hook/` and bundle with `tsup` to `<15ms` standalone `.mjs` scripts.
3. **Step 3: Commander.js CLI Subcommands**: Implement `preset`, `widget`, `theme`, `lang`, `doctor`, and `preview` in `packages/sline/src/cli/`.
4. **Step 4: Ink / React TUI Dashboard**: Implement the interactive onboarding wizard and Jules-style split-panel dashboard with live preview in `packages/sline/src/tui/`.
5. **Step 5: Official Documentation Site (`packages/site`)**: Scaffold the documentation website using Astro Starlight, styled after `https://antigravity.google/docs`.
6. **Step 6: Testing, CI/CD & Workshop Documentation**: Add automated unit tests, cross-platform verification, `CONTRIBUTING.md`, and `ARCHITECTURE.md`.
