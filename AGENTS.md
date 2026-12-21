# Agent Guidelines for sline

## Never Override Stable User Config or Hooks

Developers using `sline` locally rely on `~/.config/sline/config.json` and `~/.gemini/antigravity-cli/hooks/sline-render.mjs` for their live Antigravity CLI (`agy`) statusline — and their global `sline` binary (`npm link` / `pnpm link --global`) often points directly to the **main checkout's** `packages/sline/bin/sline.js` (`dist/`).

- **Keep the main checkout on `master`:** Never check out feature, fix, or preview branches directly in the main repository checkout — building a non-`master` branch there replaces the `dist/` executed by global `sline`. Always develop and preview non-`master` branches inside a separate git worktree (e.g. `.worktrees/<name>`).
- **Do not** run `sline init`, global `sline`, or unisolated `node packages/sline/dist/index.js` commands against the default home config while developing or testing.
- **TUI development:** Use `pnpm dev:tui` (`scripts/dev.mjs`), which sets `SLINE_CONFIG_PATH`, `SLINE_HOME_DIR`, and `SLINE_WORKSPACE_DIR` inside `./.sline-dev/` so pressing `[S]` or saving presets never touches `~/.config/sline` or `~/.gemini`.
- **Live `agy` footer preview in a worktree:** Use `pnpm dev:hook` (`scripts/dev.mjs`), which generates `./.sline-dev/hook.mjs` and updates `statusLine` in `./.gemini/settings.json` (both `.sline-dev/` and `.gemini/` are gitignored).
- **Automated tests & one-off hook checks:** Vitest automatically loads `tests/vitest-setup.ts` to sandbox `SLINE_CONFIG_PATH`, `SLINE_HOME_DIR`, `SLINE_WORKSPACE_DIR`, and `SLINE_CACHE_DIR` under `os.tmpdir()`. For one-off CLI/hook scripts outside Vitest, set those same env vars explicitly.
- **Keep `pnpm build` pure:** `pnpm build` must only compile `packages/*` (`dist/`). Never add git-branch detection or `.gemini/settings.json` side effects to `pnpm build`.

## Workspace & Verification Workflow

1. In a fresh clone or worktree, run `pnpm install` and `pnpm build` before `pnpm test` (`packages/sline` resolves built exports from `@sline/core/dist`).
2. Before pushing or opening a PR, run:
   ```bash
   pnpm build && pnpm typecheck && pnpm lint && pnpm test
   ```
3. See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution paths and developer scripts, and [docs/DEV_ISOLATION.md](docs/DEV_ISOLATION.md) for the full Stable User vs. Dev isolation reference.
