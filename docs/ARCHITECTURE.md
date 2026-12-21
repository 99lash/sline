# Architecture and System Design

## 1. System Overview

`sline` is a modular statusline manager and terminal dashboard designed for developer environments and AI coding terminals. It provides a two-tier architecture separating interactive configuration from runtime execution:

1. **Management Tier**: An interactive terminal user interface (TUI) and command-line interface (CLI) for managing themes, widgets, presets, and settings without runtime overhead.
2. **Hook Execution Tier**: An ultra-lean, pre-compiled standalone ECMAScript module deployed to terminal hook directories, executing on each prompt cycle within a strict latency budget (<15ms).

---

## 2. Monorepo Structure

The project uses `pnpm` workspaces:

```text
sline/
├── pnpm-workspace.yaml
├── package.json
├── packages/
│   ├── core/         # Core business logic, widget interfaces, theme schemas, i18n
│   ├── sline/        # CLI binary, interactive TUI, and hook bundler
│   └── site/         # Documentation website
├── docs/             # Technical architecture and developer guides
├── .github/          # CI/CD workflows and issue templates
├── CONTRIBUTING.md   # Contributor guide
├── LICENSE           # MIT License
└── README.md
```

### Package Roles
- `packages/core`: Contains the schema definitions, built-in widget registry, color theme definitions, internationalization loader, and formatting helpers (visual width calculation, ANSI handling).
- `packages/sline`: Contains the CLI command router (built with Commander), the full-screen terminal dashboard (built with Ink/React), and deployment adapters for terminal environments.
- `packages/site`: Contains the public documentation and showcase site.

---

## 3. Data Flow and Runtime Execution

```
[ Terminal Cycle / Keystroke ]
             │
             ▼
[ Standalone Fast Hook: sline-render.mjs ] (<15ms)
   ├── Parse JSON metadata from stdin (<1ms)
   ├── Read cached quota snapshot (~/.gemini/tmp/real_quota_cache.json) (<1ms)
   ├── Query cached Git branch / state (<5ms)
   ├── Query process memory RSS (<3ms)
   └── Format and wrap ANSI output (<1ms)
             │
             ▼
[ Rendered Terminal Statusline ]
```

### Background Asynchronous Updates
When statusline cache data (e.g., API quota balance) exceeds its validity threshold (>30s), the fast hook triggers an asynchronous, detached background fetch worker via `proc.unref()`. The render path returns immediately using cached data while the background worker refreshes the snapshot atomically.

---

## 4. Performance Budgets and Guardrails

| Component / Task | Execution Technique | Latency Budget |
|---|---|---|
| Stdin JSON Stream Parse | Streaming buffer with timeout fallback | < 1ms |
| Model / Context Metadata | Direct extraction from input stream | 0ms |
| Process Memory (RSS) | PPID lookup with cached fallback | < 3ms |
| Git Branch / Status | Fast `git rev-parse` with memoization | < 5ms |
| API Quota & Countdown | Atomic read from local cache file | < 1ms |
| Background Worker Trigger | Detached async process | 0ms (non-blocking) |
| Visual Width Wrap | CJK-aware width calculation on stripped ANSI | < 1ms |
| **Total Hook Render** | **Guaranteed sub-turn latency** | **< 15ms** |

---

## 5. Configuration Schema

Configuration for a normal user is stored in `~/.config/sline/config.json` (during local development and testing, `SLINE_CONFIG_PATH`, `SLINE_HOME_DIR`, `SLINE_WORKSPACE_DIR`, and `SLINE_CACHE_DIR` isolate all reads/writes from your stable user setup — see [docs/DEV_ISOLATION.md](DEV_ISOLATION.md)):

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
    { "id": "memory-usage", "enabled": true }
  ],
  "presets": {
    "minimal": {
      "theme": "minimal",
      "separator": "bullet",
      "widgets": ["model-name", "quota", "git-branch"]
    }
  }
}
```

---

## 6. Cross-Platform Considerations

- **Atomic File Operations**: Cache updates write to temporary files first and use atomic rename operations to prevent read collisions across multiple open terminal sessions.
- **East Asian Character Width**: ANSI-stripped strings compute visual columns correctly (2 columns for CJK characters and full-width glyphs, 1 column for standard ASCII).
- **Windows File Encodings**: File reading routines strip UTF-8 BOM markers (`\uFEFF`) before parsing JSON, and file writers enforce clean UTF-8.
