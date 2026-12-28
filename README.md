<p align="center">
  <img src="docs/assets/sline-icon.svg" width="88" height="88" alt="sline logo">
</p>

<h1 align="center">sline</h1>

<p align="center">
  <a href="https://github.com/99lash/sline/stargazers"><img src="https://img.shields.io/github/stars/99lash/sline?style=flat" alt="GitHub stars"></a>
  <a href="https://github.com/99lash/sline/releases/latest"><img src="https://img.shields.io/github/v/release/99lash/sline?style=flat" alt="Latest release"></a>
  <a href="https://www.npmjs.com/package/sline-cli"><img src="https://img.shields.io/npm/v/sline-cli?style=flat" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg?style=flat" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen?style=flat" alt="Node.js >=18">
</p>

<p align="center">
  Always-on quota, usage, and context visibility right inside your Antigravity CLI.
</p>

<p align="center">
  <img src="docs/assets/sline-demo.gif" width="100%" alt="sline TUI Dashboard Demo">
</p>

**sline** is a customizable statusline for the Google Antigravity CLI (`agy`) that lets you monitor your agent provider usage, quota reset timers, and session context window at a glance, without typing commands every time you want to check.

- **Know your limits before you hit them:** live 5-hour and weekly quota bars with countdown timers, truncated honestly so remaining quota is never rounded up.
- **Built for Orchestrator workflows:** displays `Orchestrator (Planner × Executor)` and expands mixed-provider sessions into aligned, color-coded `Gemini` and `Claude` rows.
- **Tune it live, not by editing JSON:** browse 29 widgets, built-in themes, presets, separators, and 5 languages with instant preview in the TUI, or run CLI subcommands mid-session via `!sline <command>`.
- **Fast and low-friction:** a lightweight, non-blocking hook keeps your prompt responsive, with `sline doctor` to verify configuration health and render latency.

## Installation

```bash
npm install -g sline-cli
pnpm add -g sline-cli
npx sline-cli
```

If upgrading from a local `npm link`, run `npm unlink -g sline sline-monorepo` first to avoid `EEXIST`.

## Quickstart

Launch the interactive TUI dashboard from a regular terminal to configure and deploy your statusline:

```bash
sline
```

Already inside an active Antigravity CLI session? Antigravity's `!` shell escape runs non-interactively (without a TTY), so bare `!sline` prints CLI help instead of opening the full-screen TUI. Use CLI subcommands directly mid-session (e.g. `!sline theme antigravity-neon`, `!sline preset use minimal`, `!sline doctor`), or run `sline` in another terminal tab/pane for the interactive dashboard.

## CLI Reference

```bash
sline doctor
sline preview
sline theme list
sline theme antigravity-neon
sline preset list
sline preset use minimal
sline widget list
sline lang zh-tw
```

Themes control colors and separators; presets group widget configurations; widgets surface quota, reset, model, git, and system details right below your prompt.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Contributing](CONTRIBUTING.md)

## Contributing

See the [contribution guide](CONTRIBUTING.md) for development setup and contribution paths.

## License

[MIT](LICENSE)
