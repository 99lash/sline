# Two-Tier Architecture & Performance Design

`sline` achieves high performance and rich interactive management through a strict two-tier architecture.

## Architecture Overview

```text
[ User Interaction ] ──> Management Tier (React/Ink TUI + Commander CLI)
                              │
                              ▼ Writes
                       ~/.config/sline/config.json
                              │
                              ▼ Deploys
[ Keystroke / Prompt ] ──> Hook Execution Tier (~/.gemini/antigravity-cli/hooks/sline-render.mjs)
                              │
                              ├─ Stdin Stream Parse (<1ms)
                              ├─ Atomic Quota Cache Read (<1ms)
                              ├─ Fast Memoized Git Query (<5ms)
                              ├─ PPID RSS Memory Query (<3ms)
                              └─ CJK Width TrueColor Wrap (<1ms)
                              │
                              ▼
                     [ Rendered Statusline ] (Instant / Sub-turn)
```

## 1. Management Tier
- Handles interactive UI, keybindings, 3-tier settings synchronization, and validation.
- Executed on-demand by user commands (interactive TUI in a TTY terminal, or non-interactive CLI subcommands via `!sline <command>`).

## 2. Hook Execution Tier
- Zero external runtime dependencies.
- Standalone `.mjs` module inlining `@sline/core`.
- Asynchronous background quota updates via detached `proc.unref()`.
- Fast in-process execution without loading heavy CLI or UI frameworks.
