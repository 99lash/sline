# sline

Live quota tracking and a terminal dashboard for the Antigravity CLI.

<p align="center">
  <a href="https://www.npmjs.com/package/@ashrad/sline"><img src="https://img.shields.io/npm/v/%40ashrad/sline" alt="npm version"></a>
  <a href="https://github.com/99lash/sline/releases/latest"><img src="https://img.shields.io/github/v/release/99lash/sline" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen" alt="Node.js >=18">
</p>

<p align="center"><img src="docs/assets/sline-preview.png" width="800" alt="sline TUI Dashboard Preview"></p>

## What is it?

`sline` is a statusline and terminal dashboard for the Google Antigravity CLI (`agy`). Track live quota and reset times, including Orchestrator planner × executor multi-pool views. Fast, non-blocking hook rendering keeps the statusline responsive; the interactive TUI lets you preview and configure themes, presets, widgets, and languages.

## Installation

```bash
npm install -g @ashrad/sline
pnpm add -g @ashrad/sline
npx @ashrad/sline
```

If upgrading from a local `npm link`, run `npm unlink -g sline sline-monorepo` first to avoid `EEXIST`.

## Quickstart

Run the interactive setup:

```bash
sline
```

In an active Antigravity CLI session, use `!sline` to open the TUI.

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

Themes control colors and separators; presets group widget configurations; widgets add quota, reset, model, and system information to the statusline.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Contributing](CONTRIBUTING.md)

## Contributing

See the [contribution guide](CONTRIBUTING.md) for development setup and contribution paths.

## License

[MIT](LICENSE)
