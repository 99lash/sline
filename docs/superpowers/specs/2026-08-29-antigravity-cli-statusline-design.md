# Antigravity CLI Statusline (`agy-statusline`) - Architecture & Design Specification

- **Date**: 2026-08-29
- **Target Release / Educational Milestone**: CS Course / Workshop (Early 2027) & Open-Source Community

---

## 1. Executive Summary & Goals

`agy-statusline` is a standalone, developer-friendly Command-Line Interface (CLI) and Terminal User Interface (TUI) utility designed to configure, customize, and manage the Antigravity CLI (`agy`) statusline footer.

### Key Objectives
1. **Zero AI Token Waste**: Configuration, theming, and element management are handled entirely locally via interactive TUI or single CLI commands, eliminating the need to consume AI context window tokens.
2. **Dual Management Interface**:
   - **`gh` CLI style**: Instant, scriptable single commands for direct terminal manipulation (e.g., `agy-statusline widget enable git-branch`).
   - **`gh-dash` / Jules CLI style**: Full-screen interactive TUI dashboard with live statusline preview, drag/reorder controls, and preset management.
3. **Two-Tier High-Performance Architecture**:
   - **Management Tier**: Rich React / Ink + Commander.js application for interactive configuration.
   - **Hook Execution Tier**: An ultra-lean, zero-dependency ES module hook deployed directly to Antigravity's hook directory (`~/.gemini/antigravity-cli/hooks/`), executing in `<15ms` on every keystroke/turn without loading heavy React/TUI dependencies.
4. **Jules CLI Aesthetic + Antigravity Palette**:
   - Structured card panels, rounded borders, clear breadcrumbs, and Google DeepMind Antigravity signature neon accents (`#57caff`, `#5cdb6d`, `#ffd427`, `#ff7daf`).
5. **Cross-Platform & Educational Ready**:
   - Clean, modular TypeScript codebase designed for computer science students to easily read, extend, and contribute new widgets, themes, and translations.

---

## 2. High-Level Architecture

```mermaid
graph TD
    subgraph "User Interaction Layer"
        UserCLI["Terminal Commands (agy-statusline set, init, doctor)"]
        UserTUI["Interactive TUI Dashboard (Ink / React)"]
    end

    subgraph "Core Engine (Node.js / TypeScript)"
        CLIParser["Commander.js CLI Router"]
        ConfigManager["Config Manager (~/.config/agy-statusline/config.json)"]
        PresetManager["Preset Manager (Local Presets + Export/Import)"]
        SyncEngine["AGY 3-Tier Settings & Trusted Hooks Syncer"]
        I18nEngine["i18n Localization Engine (en, zh-tw, ja, tl, es)"]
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
    ConfigManager --> SyncEngine
    PresetManager --> ConfigManager
    SyncEngine --> AGYSettings
    SyncEngine --> TrustedHooks
    SyncEngine --> FastHook
    
    FastHook -. reads .-> QuotaCache
    FastHook -. triggers if stale .-> BgQuotaWorker
    BgQuotaWorker -. updates .-> QuotaCache
```

---

## 3. User Flows & Experiences

### 3.1 First-Time User Experience (Onboarding Flow)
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

### 3.2 Interactive TUI Dashboard (`gh-dash` / Jules Style)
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

### 3.3 Single Command CLI (`gh` Style)
For rapid automation, dotfiles scripting, and quick toggles:
```bash
# Preset Management
agy-statusline preset list
agy-statusline preset use cyberpunk
agy-statusline preset create my-preset
agy-statusline preset export cyberpunk -o ./cyberpunk.json
agy-statusline preset import ./my-preset.json

# Widget Management
agy-statusline widget list
agy-statusline widget enable git-branch quota memory-usage
agy-statusline widget disable artifacts
agy-statusline widget reorder model-name quota git-branch

# Quick Theme & Language Switching
agy-statusline theme catppuccin-mocha
agy-statusline lang zh-tw

# System Health & Doctor
agy-statusline doctor
agy-statusline preview
```

---

## 4. Preset & Configuration System

### 4.1 Configuration Schema (`~/.config/agy-statusline/config.json`)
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

### 4.2 AGY Settings 3-Tier Synchronization
Whenever settings or presets are applied, `agy-statusline` updates:
1. `~/.gemini/antigravity-cli/settings.json` (Priority 1)
2. `~/.gemini/settings.json` (Priority 2)
3. `<workspace>/.gemini/settings.json` (if present)
4. `~/.gemini/trusted_hooks.json` (adds exact path and `$HOME` / `%USERPROFILE%` aliases)

---

## 5. Runtime Hook Execution & Performance Guardrails

### 5.1 Latency Optimization Strategy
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

## 6. Cross-Platform Safeguards & Edge Cases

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

## 7. Project Structure & Open-Source Modularity

The project is structured into clean, independent modules so CS students can easily contribute:

```
agy-cli-statusline/
├── bin/
│   └── agy-statusline.js          # CLI entry point
├── src/
│   ├── cli/                       # Commander.js command handlers
│   │   ├── commands/              # init, preset, widget, theme, lang, doctor, status
│   │   └── index.ts
│   ├── tui/                       # React / Ink Components
│   │   ├── components/            # LivePreview, WidgetList, Inspector, HelpBar
│   │   ├── views/                 # DashboardView, OnboardingView, PresetModal
│   │   └── App.tsx
│   ├── engine/                    # Business & Sync Logic
│   │   ├── config.ts              # Config file loader & validator
│   │   ├── syncer.ts              # 3-tier settings & trusted_hooks syncer
│   │   ├── preset.ts              # Preset CRUD and export/import
│   │   └── doctor.ts              # System health checker
│   ├── hook/                      # Zero-Dependency Standalone Hook Template
│   │   ├── renderer.mjs           # The deployed hook script
│   │   └── fetch-quota.mjs        # The background detached quota fetcher
│   ├── widgets/                   # Built-in widget definitions & formatters
│   │   ├── model.ts
│   │   ├── quota.ts
│   │   ├── git.ts
│   │   ├── memory.ts
│   │   └── custom.ts
│   ├── themes/                    # Theme definitions (Antigravity Neon, Catppuccin, Nord, etc.)
│   └── locales/                   # i18n JSON files (en.json, zh-tw.json, ja.json, tl.json)
├── tests/                         # Unit tests (Vitest / Jest)
├── package.json
├── tsconfig.json
└── README.md
```

---

## 8. Next Steps & Implementation Roadmap

1. **Step 1: Core Foundation & Types**: Setup TypeScript project, config schema, and 3-tier AGY settings syncer.
2. **Step 2: Fast Zero-Dependency Hook**: Implement and test the sub-15ms hook renderer and background quota fetcher.
3. **Step 3: Commander.js CLI Subcommands**: Implement `preset`, `widget`, `theme`, `lang`, `doctor`, and `preview`.
4. **Step 4: Ink / React TUI Dashboard**: Implement the interactive onboarding wizard and Jules-style split-panel dashboard with live preview.
5. **Step 5: Testing, Cross-Platform Verification & Workshop Documentation**: Add automated unit tests, test on Linux/macOS/Windows, and write contributor guides for CS students.
