# Agent Guidelines for sline

## Never Override Stable User Config or Hooks

Developers using `sline` locally rely on `~/.config/sline/config.json` and `~/.gemini/antigravity-cli/hooks/sline-render.mjs` for their live Antigravity CLI (`agy`) statusline.

- **Do not** run `sline init`, global `sline`, or unisolated `node packages/sline/dist/index.js` commands against the default home config while developing or testing.
- **TUI development:** Use `pnpm dev:tui` (`scripts/dev.mjs`), which sets `SLINE_CONFIG_PATH` to `./.sline-dev/config.json` inside the current repo/worktree.
- **Live `agy` footer preview in a worktree:** Use `pnpm dev:hook` (`scripts/dev.mjs`), which generates `./.sline-dev/hook.mjs` and updates `statusLine` in `./.gemini/settings.json` (both `.sline-dev/` and `.gemini/` are gitignored).
- **Automated tests & one-off hook checks:** Always isolate via `SLINE_CONFIG_PATH`, `SLINE_QUOTA_CACHE_PATH`, and `SLINE_CACHE_DIR` pointing to a temporary directory.
- **Keep `pnpm build` pure:** `pnpm build` must only compile `packages/*` (`dist/`). Never add git-branch detection or `.gemini/settings.json` side effects to `pnpm build`.

## Workspace & Verification Workflow

1. In a fresh clone or worktree, run `pnpm install` and `pnpm build` before `pnpm test` (`packages/sline` resolves built exports from `@sline/core/dist`).
2. Before pushing or opening a PR, run:
   ```bash
   pnpm build && pnpm typecheck && pnpm lint && pnpm test
   ```
3. See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution paths and developer scripts.
