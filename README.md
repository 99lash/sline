# sline

**Agentic CLI Statusline and Terminal Dashboard**  
Configurable, low-latency (<15ms), zero-token statusline footers and management tools for AI terminals.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![pnpm workspace](https://img.shields.io/badge/pnpm-monorepo-orange.svg)](pnpm-workspace.yaml)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](package.json)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[Features](#key-features) | [Quickstart](#quickstart) | [CLI Reference](#cli-reference) | [Documentation](#documentation) | [Contributing](#contributing) | [License](#license)

---

## Overview

`sline` is a command-line interface and terminal dashboard designed to configure, customize, and manage statusline footers for agentic AI terminals (supporting Antigravity CLI and Claude Code).

Instead of consuming AI context window tokens to modify prompt footers, `sline` enables local configuration, instant previews, and widget management via single commands or an interactive terminal dashboard.

```text
+--------------------------------------------------------------------------+
| Antigravity Statusline Manager (sline) v1.0.0              [Preset: dev] |
+--------------------------------------------------------------------------+
| > LIVE STATUSLINE PREVIEW:                                               |
| [ Claude 3.7 Sonnet ] -- [ Quota: 86% (2h 15m) ] -- [ main* ]            |
+--------------------------------------------------------------------------+
| Active Widgets                      | Widget / Theme Inspector           |
| [x] 1. model-name                   | Selected: model-name               |
| [x] 2. quota                        | Display Name: Model Badge          |
| [x] 3. quota-reset-countdown        | Color: Auto                        |
| [x] 4. git-branch                   | Show Icon: [Yes]                   |
| [x] 5. vcs-dirty                    |------------------------------------|
| [x] 6. memory-usage                 | Global Theme: Antigravity Neon     |
| [ ] 7. artifacts                    | Separator: Slanted Powerline       |
| [ ] 8. custom-battery               | Multi-line Wrap: Auto (80 cols)    |
+-------------------------------------+------------------------------------+
  [Space] Toggle  [Shift+Up/Down] Reorder  [Tab] Switch Pane  [S] Save  [Q] Quit
```

---

## Key Features

- **Zero AI Token Overhead**: Configure and manage footers locally without consuming LLM context window tokens.
- **Sub-15ms Hook Latency**: Compiles and deploys a standalone, zero-dependency hook script to the terminal runtime.
- **Dual Interface Modes**:
  - Scriptable, single-command CLI for automation and dotfiles.
  - Interactive full-screen terminal dashboard with real-time statusline preview.
- **In-Session Shell Escape (`!sline`)**: Trigger configuration directly from inside an active prompt session without leaving the terminal.
- **Themes and Glyphs**: Built-in TrueColor themes and customizable Powerline/ASCII glyph separators.
- **Internationalization**: Multilingual support with localization loader.
- **Automated Diagnostics (`sline doctor`)**: Verifies settings consistency, registered hooks, and runtime execution latencies.

---

## Quickstart

### Installation

Install `sline` globally using your preferred package manager:

```bash
# Using npm
npm install -g @sline/cli

# Using pnpm
pnpm add -g @sline/cli

# Or run directly without installation
npx @sline/cli
```

### Initial Setup
Run `sline` to start the interactive configuration process:
```bash
sline
```

---

## CLI Reference

```bash
# Preset Management
sline preset list
sline preset use minimal
sline preset create my-dev
sline preset export my-dev -o ./sline-dev.json
sline preset import ./sline-dev.json

# Widget Management
sline widget list
sline widget enable git-branch quota
sline widget disable artifacts
sline widget reorder model-name quota git-branch

# Theming and Localization
sline theme antigravity-neon
sline theme list
sline lang zh-tw

# Diagnostics and Preview
sline doctor
sline preview
```

---

## Documentation

Comprehensive technical specifications and system internals are documented separately:

- [Architecture and Data Flow](docs/ARCHITECTURE.md)
- [Contribution Guide](CONTRIBUTING.md)

---

## Contributing

We welcome open-source contributions. The codebase is designed for fast, modular improvements with contribution paths achievable in under 20-30 minutes:

- Adding color themes
- Adding localization translations
- Adding statusline widgets

Please review the [Contributing Guide](CONTRIBUTING.md) before submitting pull requests.

---

## License

This project is licensed under the [MIT License](LICENSE).  
Copyright (c) 2026 sline contributors.
