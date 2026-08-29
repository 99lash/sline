# `sline` (Agentic CLI Statusline) - Architecture & Design Specification

- **Date**: 2026-08-29
- **Target Release / Educational Milestone**: CS Course / Workshop (Early 2027) & Open-Source Community
- **Package Manager**: `pnpm`
- **CLI / Binary Name**: `sline`
- **Supported AI Terminals**: Antigravity CLI (`agy`) [Primary], Claude Code [Adapter Ready]

---

## 1. Executive Summary & Goals

`sline` is a standalone, developer-friendly Command-Line Interface (CLI) and Terminal User Interface (TUI) utility designed to configure, customize, and manage statusline footers for Agentic AI Terminals (starting with Google Antigravity CLI and architected with adapters for Claude Code).

### Key Objectives
1. **Zero AI Token Waste**: Configuration, theming, and element management are handled entirely locally via interactive TUI or single CLI commands, eliminating the need to consume AI context window tokens.
2. **Dual Management Interface**:
   - **`gh` CLI style**: Instant, scriptable single commands for direct terminal manipulation (e.g., `agy-statusline widget enable git-branch`).
   - **`gh-dash` / Jules CLI style**: Full-screen interactive TUI dashboard with live statusline preview, drag/reorder controls, and preset management.
3. **Two-Tier High-Performance Architecture**:
   - **Management Tier**: Rich React / Ink + Commander.js application for interactive configuration.
   - **Hook Execution Tier**: An ultra-lean, pre-compiled zero-dependency ES module hook deployed directly to Antigravity's hook directory (`~/.gemini/antigravity-cli/hooks/agy-statusline-render.mjs`), executing in `<15ms` on every keystroke/turn without loading heavy React/TUI dependencies.
4. **Jules CLI Aesthetic + Antigravity Palette**:
   - Structured card panels, rounded borders, clear breadcrumbs, and Google DeepMind Antigravity signature neon accents (`#57caff`, `#5cdb6d`, `#ffd427`, `#ff7daf`).
5. **Modular Adapter Pattern for Future AI Terminals**:
   - Single package with `pnpm`, structured with a shared `src/core/` engine and modular terminal adapters (`src/adapters/antigravity/`, `src/adapters/claude/`).
6. **Cross-Platform & Educational Ready**:
   - Written in modern TypeScript, bundled with `tsup`/`esbuild`. Designed for computer science students to easily read, extend, and contribute new widgets, themes, and translations.

---

## 2. Technical Rationales & Architectural Decisions

### 2.1 Why TypeScript Source + Pre-bundled ES Module (`.mjs`) Hook?
- **Development Experience**: Developers and CS students write 100% typed TypeScript in `src/hook/renderer.ts`.
- **Zero Runtime Compilation Overhead**: Instead of running `tsx` or `ts-node` at runtime (which adds a 200–500ms compilation delay per keystroke), `tsup` bundles the hook into a standalone, tree-shaken `.mjs` file with 0 external npm dependencies during build/deployment.
- **Sub-15ms Cold Start**: Antigravity executes `node ~/.gemini/antigravity-cli/hooks/agy-statusline-render.mjs` directly with native V8 speed.

### 2.2 Why a Single Cross-Platform Node.js Hook vs `.sh` / `.ps1` Scripts?
| Aspect | Old Approach (`.sh` + `.ps1`) | Our Architecture (Pre-bundled `.mjs`) |
|---|---|---|
| **Code Duplication** | Logic duplicated across Bash, awk, and PowerShell | Single unified TypeScript codebase |
| **JSON Parsing** | Requires external `jq` on Linux/macOS; complex regex | Native `JSON.parse()` in V8 (`<0.5ms`) |
| **Windows Performance** | `powershell.exe` cold start takes **500ms–1.5s** | Node.js process executes in **<15ms** |
| **Windows Compatibility** | Fails if `sh.exe` / Git Bash is missing from PATH | 100% native across macOS, Linux, and Windows |
| **Color & Glyphs** | Inconsistent 24-bit TrueColor support across shells | Standard ANSI TrueColor escape sequences |

### 2.3 Why Single Package with Modular Adapters over Full Monorepo?
- Avoids npm publishing and cross-package versioning overhead (e.g. publishing 4 separate packages).
- Shared `src/core/` provides common TUI components, preset schemas, theme rendering, and i18n.
- Terminal-specific settings (e.g., AGY 3-tier settings + `trusted_hooks.json` vs Claude Code `CLAUDE.md` / `config.json`) live inside isolated adapters under `src/adapters/`.
- Can be seamlessly migrated to a `pnpm-workspace` multi-package monorepo in the future when multi-terminal support matures.

---

## 3. High-Level Architecture

```mermaid
graph TD
    subgraph "User Interaction Layer"
        UserCLI["Terminal Commands (sline preset, widget, doctor)"]
        UserTUI["Interactive TUI Dashboard (Ink / React)"]
        InSessionEscape["In-Session Shell Escape: !sline (0-Token Local Execution)"]
        InSessionSkill["In-Session Slash Command: /sline (Skill Auto-Complete Trigger)"]
    end

    subgraph "Core Engine (src/core/)"
        CLIParser["Commander.js CLI Router"]
        ConfigManager["Config Manager (~/.config/sline/config.json)"]
        PresetManager["Preset Manager (Local Presets + Export/Import)"]
        I18nEngine["i18n Localization Engine (en, zh-tw, ja, tl, es)"]
        WidgetEngine["Widget Definitions & Custom Command Runner"]
        ThemeEngine["TrueColor Theme & Powerline Glyphs Engine"]
    end

    subgraph "Terminal Adapters (src/adapters/)"
        AGYAdapter["Antigravity Adapter (3-Tier Settings, Trusted Hooks, Quota Scraper)"]
        ClaudeAdapter["Claude Code Adapter (Statusline Settings, Cost Adapter)"]
    end

    subgraph "Antigravity CLI Runtime Environment"
        AGYSettings["~/.gemini/antigravity-cli/settings.json\n~/.gemini/settings.json\n<workspace>/.gemini/settings.json"]
        TrustedHooks["~/.gemini/trusted_hooks.json"]
        FastHook["~/.gemini/antigravity-cli/hooks/agy-statusline-render.mjs\n(Zero-Dependency, <15ms Execution)"]
        BgQuotaWorker["~/.gemini/antigravity-cli/hooks/fetch-local-quota.mjs\n(Detached Async Worker)"]
        QuotaCache["~/.gemini/tmp/real_quota_cache.json"]
    end

    UserCLI --> CLIParser
    UserTUI --> ConfigManager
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
When a user runs `agy-statusline` without prior setup:
1. **Welcome Screen**: Clean Jules-style bordered card with Antigravity logo.
2. **Language Selection**: Choose interface language (`en`, `zh-tw`, `ja`, `tl`, etc.).
3. **Preset / Elements Selection**:
   - Option to pick a starter preset (`Standard`, `Minimalist`, `Power User`, `Quota Tracker`).
   - Or customize elements via interactive checklist.
4. **Theme Selection**:
   - Auto-detect terminal color capabilities (TrueColor / 256-color) and background.
   - Choose default theme (Antigravity Neon, Catppuccin, Tokyo Night, Nord, etc.).
5. **Auto-Deployment & Migration**:
   - Detects if legacy hooks exist (e.g. `AndyAWD/antigravity-cli-statusline`) and offers automatic backup/migration.
   - Compiles and writes zero-dependency hook to `~/.gemini/antigravity-cli/hooks/`.
   - Updates 3-tier `settings.json` and `trusted_hooks.json`.

### 4.2 Interactive TUI Dashboard (`gh-dash` / Jules Style)
Running `agy-statusline` (or `agy-statusline dashboard`):

```
╭──────────────────────────────────────────────────────────────────────────╮
│ 🌌 Antigravity Statusline Manager v1.0.0                      [Preset: dev]│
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

### 4.3 In-Session AGY Execution (Zero-Token vs Chat Trigger)
Users working inside an active Antigravity CLI session can manage their statusline without switching terminal tabs:
1. **Zero-Token Native Shell Escape (`!sline`)**:
   - Typing `!sline` directly inside the `agy` prompt uses the CLI's native shell escape.
   - It intercepts the input locally, launches the interactive `sline` TUI, and consumes **0 AI tokens**.
2. **Auto-Complete Slash Command (`/sline`)**:
   - `sline` automatically registers a lightweight skill (`~/.gemini/config/skills/sline/SKILL.md`) enabling `/sline` to auto-complete in the AGY slash command picker for users who prefer typing `/`.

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

### 5.1 Configuration Schema (`~/.config/agy-statusline/config.json`)
```json
{
  "$schema": "https://raw.githubusercontent.com/username/agy-statusline/main/schema.json",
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
Whenever settings or presets are applied, `agy-statusline` updates:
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

## 7. Cross-Platform Safeguards & Edge Cases

1. **Windows UTF-8 & BOM Immunity**:
   - All file writes use `{ encoding: 'utf8' }` without BOM.
   - All file reads strip leading `\uFEFF` before calling `JSON.parse()`.
2. **Windows Path Escaping**:
   - Automatically handles backslashes vs forward slashes in JSON configurations and `trusted_hooks.json`.
3. **Windows PowerShell Spawning Lag Avoidance**:
   - Avoids running heavy PowerShell commands in the synchronous hook render loop. All system and quota probes are offloaded to background workers or native Node `process.memoryUsage()`.
4. **Terminal Width & CJK Character Width**:
   - Accurately computes display widths for Chinese/Japanese/Korean and emoji glyphs so statusline does not wrap awkwardly mid-badge.
5. **Diagnostics & Self-Healing (`agy-statusline doctor`)**:
   - Tests hook syntax and execution time in milliseconds.
   - Verifies 3-tier settings consistency.
   - Checks `trusted_hooks.json` registrations.
   - Verifies Git availability in system PATH.

---

## 8. Project Structure & Open-Source Modularity

```
agy-cli-statusline/
├── bin/
│   └── agy-statusline.js          # CLI entry point executable
├── src/
│   ├── core/                      # Shared core logic across any terminal
│   │   ├── config/                # Config loader, schema validator, preset manager
│   │   ├── widgets/               # Standard widgets (model, memory, git, time, custom cmd)
│   │   ├── themes/                # Antigravity Neon, Catppuccin, Nord, TrueColor palette
│   │   ├── i18n/                  # Localization engine (en, zh-tw, ja, tl, es)
│   │   └── formatters/            # Smart multiline wrap, ANSI formatting, Powerline glyphs
│   ├── adapters/                  # Terminal-specific adapters
│   │   ├── antigravity/           # 3-tier settings syncer, trusted_hooks, real quota scraper
│   │   └── claude/                # Claude Code statusline hook adapter (future ready)
│   ├── cli/                       # Commander.js command handlers
│   │   ├── commands/              # init, preset, widget, theme, lang, doctor, status
│   │   └── index.ts
│   ├── tui/                       # React / Ink Components (Jules CLI style)
│   │   ├── components/            # LivePreview, WidgetList, Inspector, HelpBar
│   │   ├── views/                 # DashboardView, OnboardingView, PresetModal
│   │   └── App.tsx
│   └── hook/                      # Zero-Dependency Standalone Hook Template (bundled to .mjs)
│       ├── renderer.ts            # Fast hook entry point (compiled to agy-statusline-render.mjs)
│       └── fetch-quota.ts         # Detached async quota worker
├── locales/                       # JSON translation files (en.json, zh-tw.json, ja.json, tl.json)
├── tests/                         # Unit tests (Vitest)
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── tsup.config.ts
└── README.md
```

---

## 9. Implementation Roadmap

1. **Step 1: Core Foundation & Types**: Initialize TypeScript + `pnpm` project, config schema, and 3-tier AGY settings syncer.
2. **Step 2: Fast Zero-Dependency Hook**: Implement TypeScript hook templates and bundle with `tsup` to `<15ms` standalone `.mjs` scripts.
3. **Step 3: Commander.js CLI Subcommands**: Implement `preset`, `widget`, `theme`, `lang`, `doctor`, and `preview`.
4. **Step 4: Ink / React TUI Dashboard**: Implement the interactive onboarding wizard and Jules-style split-panel dashboard with live preview.
5. **Step 5: Testing, Cross-Platform Verification & Workshop Documentation**: Add automated unit tests, test on Linux/macOS/Windows, and write contributor guides for CS students.
