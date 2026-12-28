<p align="center">
  <img src="https://raw.githubusercontent.com/99lash/sline/master/docs/assets/sline-icon.svg" width="88" height="88" alt="sline logo">
</p>

<h1 align="center">sline</h1>

<p align="center">
  Always-on quota, usage, and context visibility right inside your Antigravity CLI.
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/99lash/sline/master/docs/assets/sline-demo.gif" width="100%" alt="sline TUI Dashboard Demo">
</p>

**sline** is a customizable statusline for the Google Antigravity CLI (`agy`) that lets you monitor your agent provider usage, quota reset timers, and session context window at a glance, without typing commands every time you want to check.

- Live 5-hour and weekly quota bars with honest truncated percentages and reset countdowns.
- Orchestrator `Planner × Executor` support with aligned, color-coded multi-pool rows (`Gemini`, `Claude`).
- 29 widgets, built-in themes, presets, separators, and 5 languages with live preview inside the TUI (or `!sline` mid-session).

## Install

```bash
npm install -g @ashrad/sline
pnpm add -g @ashrad/sline
npx @ashrad/sline
```

## Quickstart

```bash
sline
```

See the [documentation and source](https://github.com/99lash/sline) for setup, configuration, and contribution details.

## License

MIT
