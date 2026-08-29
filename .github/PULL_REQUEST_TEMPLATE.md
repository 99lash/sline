## Description
<!-- Summary of changes made and motivation behind them. -->

## Related Issues
<!-- Reference any related GitHub issues (e.g. Fixes #123). -->
- **Fixes:** #

## Type of Change
- [ ] **New Theme** (added theme in `packages/core/src/themes/`)
- [ ] **New Language / i18n** (added locale in `packages/core/locales/`)
- [ ] **New Widget** (added widget in `packages/core/src/widgets/`)
- [ ] **CLI / TUI Feature** (dashboard, command, presets)
- [ ] **Hook Performance** (renderer, caching, background worker)
- [ ] **Bug Fix** (non-breaking fix)
- [ ] **Documentation** (guides in `docs/`)

## Validation Steps
<!-- Describe instructions for reviewers to test and validate these changes. -->
1. 

## Pre-Merge Checklist
- [ ] `pnpm typecheck` passed (no TypeScript compiler errors)
- [ ] `pnpm lint` passed (code formatting and style checks)
- [ ] `pnpm test` passed (unit and integration tests)
- [ ] `pnpm build` completed successfully

### Verification
- [ ] Verified on Linux / macOS / Windows
- [ ] Tested with mock TUI (`pnpm dev:tui`)
- [ ] Tested with hook simulator (`pnpm test:render`)