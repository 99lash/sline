# Getting Started with sline

This guide walks you through setting up `sline` on your machine in under 2 minutes.

## 1. Quick Setup (Instant Run)

To immediately run the interactive setup wizard without globally installing:

```bash
npx sline-cli init
```

The interactive wizard will:
1. Prompt you to select your preferred language (`en`, `zh-tw`, `ja`, `tl`, `es`).
2. Offer starter presets (`Standard`, `Minimalist`, `Power User`, `Quota Tracker`).
3. Allow you to choose a TrueColor theme (`Antigravity Neon`, `Catppuccin Mocha`, `Tokyo Night`, `Nord`).
4. Automatically deploy the fast hook to `~/.gemini/antigravity-cli/hooks/sline-render.mjs`.
5. Register 3-tier `settings.json` and `trusted_hooks.json`.

## 2. In-Session Execution (`!sline <command>`)

If you are already inside an active Antigravity CLI terminal session, you can run `sline` CLI subcommands without leaving your chat using Antigravity's `!` shell escape:

```bash
!sline theme antigravity-neon
!sline preset use minimal
!sline preview
!sline doctor
```

Because Antigravity CLI executes `!` commands non-interactively (with piped stdio and no TTY), running bare `!sline` prints CLI help instead of launching the full-screen TUI. To use the interactive TUI dashboard, run `sline` in a regular terminal tab or split pane — any changes saved there apply immediately to your active session.

## 3. Verifying Health (`sline doctor`)

To verify that your installation is healthy and running within performance guardrails:

```bash
sline doctor
```

Output:
```text
sline System Diagnostics & Health Check:
──────────────────────────────────────────────────
 ✓ Node.js Runtime Version: v22.13.0 (Required: >= 18.0.0)
 ✓ Standalone Fast Hook: ~/.gemini/antigravity-cli/hooks/sline-render.mjs (Present)
 ✓ 3-Tier Antigravity Settings: Configured
 ✓ Trusted Hooks Registry: Registered
 ✓ Git CLI Availability: Available
 ✓ Rendering Latency Benchmark: 0.38ms (Budget: <15.0ms)
──────────────────────────────────────────────────
✨ All systems operational and ready.
```
