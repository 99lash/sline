# Statusline Widgets & Custom Command API

`sline` includes 26 standard widgets and supports custom shell command widgets.

## Standard Widgets Catalog

| Widget ID | Description | Default Icon |
|---|---|---|
| `model-name` | Active AI model with vendor accent colors | 🤖 |
| `quota` | 5-hour available quota percentage with 4-tier color grading | 📊 |
| `quota-reset-countdown` | Countdown timer until quota reset | ⏳ |
| `quota-weekly` | Weekly quota pool percentage (`gemini` / `3p`) | 📅 |
| `quota-weekly-countdown` | Countdown timer until weekly quota reset | ⏳ |
| `context-used` | Context window consumption percentage | 🧠 |
| `token-count` | Input/Output token counts with `k`/`M` formatting | 🔢 |
| `git-branch` | Current Git branch or detached HEAD | 🌿 |
| `vcs-dirty` | Working directory clean/dirty indicator | ⚠️ |
| `vcs-type` | Version control system identifier (`git`, `jj`, `fig`) | 📦 |
| `memory-usage` | Parent CLI process RSS memory consumption | 💾 |
| `agent-state` | Active agent execution state (`idle`, `thinking`, `working`) | ⚡ |
| `agent-profile` | Active agent persona profile badge | 👤 |
| `sandbox-status` | Terminal sandbox execution mode | 🛡️ |
| `tool-confirmation` | Tool execution confirmation pending indicator | ❓ |
| `pending-input` | Queued user inputs badge | 📥 |
| `background-tasks` | Active background tasks badge | ⚙️ |
| `subagents` | Active subagent workers count | 🤖 |
| `artifacts` | Cumulative session artifacts count | 📁 |
| `account-email` | Authenticated user email address | ✉️ |
| `plan-tier` | Subscription plan tier badge (Free, Pro, Ultra) | 💎 |
| `project-path` | Workspace folder basename | 📂 |
| `project-full-path` | Workspace absolute directory path | 🗂️ |
| `cli-version` | Antigravity CLI version string | 🏷️ |
| `conversation-id` | Truncated session conversation identifier | 💬 |
| `mode` | Terminal interaction mode (`Default`, `Plan`, `Accept-Edits`) | 🔄 |

## Custom Command Widgets

You can define custom shell commands directly in `~/.config/sline/config.json`:

```json
{
  "id": "custom-node-version",
  "enabled": true,
  "type": "command",
  "command": "node -v",
  "label": "Node",
  "color": "#5cdb6d",
  "timeoutMs": 1000
}
```
