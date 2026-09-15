## Description

This PR delivers a comprehensive overhaul and finalization of `sline`'s active widgets display, presets system, separator glyph catalog, visual selection indicators, and introduces the new **Style** subsystem.

### Key Changes
1. **Full Active Widgets Catalog (26 Standard Widgets)**:
   - Displays all 26 standard widgets in the main dashboard regardless of active preset.
   - Stripped emoji decorations in favor of clean, consistent text titles (`Model Name`, `Hourly Quota`, `Context Used`, etc.).
   - Implemented enabled-first ordering: active widgets (`[✓]`) remain pinned at the top in statusline order (reorderable via `Shift+K`/`Shift+J`), while inactive widgets (`[ ]`) are listed below.
   - Toggling an inactive widget with `Space` activates it and places it at the bottom of the active list; header dynamically reflects `Active Widgets (<enabled_count>/26)`.

2. **Presets System & Interactive Creation/Editing Wizard**:
   - Updated built-in presets: `power-user` and `quota-tracker` now enable `quota-weekly` and `quota-weekly-countdown` by default.
   - Added interactive keybindings in `PresetModal` (`p`):
     - `n`: **[N] New Preset** — Launches the 7-step wizard (`Name -> Language -> Widgets -> Style -> Separator -> Theme -> Save & Apply`).
     - `e`: **[E] Edit Preset** — Opens the wizard pre-populated with the hovered preset's values.
     - `d` / `Delete`: **[D] Delete Preset** — Deletes custom user presets (built-in presets are protected).
   - Enforces wizard completion before saving and serializes presets directly into `config.presets` in `~/.config/sline/config.json`.

3. **Streamlined Modern Separators**:
   - Removed noisy and awkward glyphs: `slant` (), `round` (), `arrow` (▶), and `ascii` (`--`).
   - Retained modern, distraction-free set: `pipe` (`│`), `bullet` (`•`), `slash` (`/`), `dot` (`·`), and `none` (` `).
   - Migrated `default` and `power-user` built-in presets from `slant` to `pipe`.
   - Removed the redundant `Preview: Model...` subtitle in `SeparatorModal`, eliminating clutter beneath hovered separators.

4. **Distinct Selection States (`(active)` vs `(preview)`)**:
   - Fixed hover cursor mutation bug: moving the cursor `j`/`k` no longer steals the `(active)` badge.
   - Saved/persisted setting displays a green `(active)` badge.
   - Hovered item displays a yellow/cyan `(preview)` badge when differing from the saved setting, while `LivePreview` updates dynamically.
   - `Enter` commits the preview as the new active setting; `Esc` reverts to the original active setting.

5. **Style Subsystem (Progress Bars, Dot Gauges & Compact Labels)**:
   - Introduced `StyleConfig` supporting `labels` (`compact` | `verbose` | `none`), `meter` (`bar` | `dots` | `text`), and `meterWidth`.
   - Context-aware label suppression in `compact` mode: omits redundant labels (`Model: Gemini` ➔ `Gemini 3.1 Pro (High)`, `Branch: main` ➔ `main`, `State: READY` ➔ `READY`), while preserving necessary identifiers on numeric counters (`artifacts 3`, `subagents 1`, `tasks 0`, `ctx 4.8%`, `mem 128MB`).
   - Implemented `formatMeter` with smooth block bars (`bar`: `█·······` / `████░░░░`) and dot gauges (`dots`: `●●●●○○○○`).
   - Standardized dynamic separators: primary separator between major badges and subtle middle dot (`·`) between inline counters.

6. **Language Support**:
   - Preserved full i18n support across 5 locales (`en`, `zh-tw`, `ja`, `tl`, `es`) with robust `en` fallback and CJK width formatting.

---

## Related Issues
- **Fixes:** #

---

## Type of Change
- [ ] **New Theme** (added theme in `packages/core/src/themes/`)
- [ ] **New Language / i18n** (added locale in `packages/core/locales/`)
- [ ] **New Widget** (added widget in `packages/core/src/widgets/`)
- [x] **CLI / TUI Feature** (dashboard, command, presets)
- [ ] **Hook Performance** (renderer, caching, background worker)
- [x] **Bug Fix** (non-breaking fix)
- [x] **Documentation** (guides in `docs/`)

---

## Validation Steps
1. **Unit & Integration Tests**:
   - Run `pnpm test` to verify all core formatting, separator catalog, meter calculations, and TUI view modes pass.
2. **Launch TUI**:
   - Run `pnpm dev:tui` (or `node packages/sline/dist/index.js`).
3. **Verify Active Widgets Display**:
   - Check that all 26 widgets are listed with clean text titles and no emojis.
   - Verify active widgets appear at the top in statusline order with `[✓]`.
   - Press `Space` on an inactive widget; verify it moves to the bottom of the active list.
   - Press `Shift+K`/`Shift+J` to reorder active widgets; verify the real-time preview updates immediately.
4. **Verify Separators (`x`)**:
   - Confirm only `pipe`, `bullet`, `slash`, `dot`, and `none` appear.
   - Confirm no redundant `Preview: Model...` subtitle is displayed.
5. **Verify Selection States**:
   - In Themes (`t`), Presets (`p`), Separators (`x`), and Languages (`l`):
   - Confirm saved item has `(active)` in green.
   - Move with `j`/`k`; confirm hovered item shows `(preview)` in yellow/cyan and statusline updates live.
   - Press `Esc`; confirm previous active setting is restored.
   - Press `Enter`; confirm previewed item becomes the new `(active)` setting.
6. **Verify Preset Wizard & Weekly Quota**:
   - In Presets (`p`), verify `power-user` and `quota-tracker` display weekly quota in the live preview.
   - Press `n`: complete the 7-step wizard (`Name -> Language -> Widgets -> Style -> Separator -> Theme -> Save & Apply`). Verify the new preset is saved and appears in `config.presets`.
   - Press `e` on the custom preset: modify an option and verify update persists.
   - Press `d` on the custom preset: verify deletion. Press `d` on `default`: verify built-in preset is protected.

---

## Pre-Merge Checklist
- [x] `pnpm typecheck` passed (no TypeScript compiler errors)
- [x] `pnpm lint` passed (code formatting and style checks)
- [x] `pnpm test` passed (unit and integration tests)
- [x] `pnpm build` completed successfully

### Verification
- [x] Verified on Linux / macOS / Windows
- [x] Tested with mock TUI (`pnpm dev:tui`)
- [x] Tested with hook simulator (`pnpm test:render`)
