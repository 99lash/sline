# `sline` - Open-Source Contribution & Student Workshop Specification

- **Date**: 2026-08-29
- **Target Audience**: CS Students (Seminars & Workshops in IT Trends 2027) & Open-Source Community Contributors
- **Repository Pattern**: `pnpm` Workspace Monorepo
- **Primary Objective**: Provide frictionless, zero-barrier contribution paths where new contributors can make a verified PR in under 30 minutes.

---

## 1. System Prerequisites & Environment Setup

To ensure autonomous agents, subagents, and human contributors do not waste time or tokens configuring tooling:

### Required Tooling
| Tool | Minimum Version | Verified on Machine | Command to Verify |
|---|---|---|---|
| **Node.js** | `>= 18.0.0` (LTS recommended) | `v22.22.2` | `node -v` |
| **pnpm** | `>= 9.0.0` | `11.24.0` | `pnpm -v` |
| **Git** | `>= 2.30.0` | `2.54.0` | `git --version` |

### One-Time Setup Commands
```bash
# Clone the repository
git clone https://github.com/your-username/sline.git
cd sline

# Install all monorepo dependencies
pnpm install

# Verify build across all packages
pnpm build
```

---

## 2. "Good First Issue" Contribution Extension Points

The codebase is modularized so that students can pick up a task without needing to understand the entire monorepo architecture.

### Path A: Adding a New TrueColor Theme (Aesthetics & Design)
- **Target File**: `packages/core/src/themes/<theme-name>.ts`
- **Estimated Time**: ~10-15 minutes
- **Instructions**:
  1. Create a new file in `packages/core/src/themes/` implementing the `ThemeDefinition` interface:
     ```ts
     import type { ThemeDefinition } from '../types';

     export const synthwaveTheme: ThemeDefinition = {
       id: 'synthwave',
       name: 'Synthwave 84',
       colors: {
         primary: '#ff7edb',
         accent: '#36f9f6',
         success: '#72f1b8',
         warning: '#fede5d',
         danger: '#fe4450',
         bg: '#262335',
         text: '#ffffff',
         subtle: '#614d85'
       }
     };
     ```
  2. Register the theme in `packages/core/src/themes/index.ts`.
  3. Run `pnpm test` to verify theme schema validation passes.

---

### Path B: Adding a New Language / Localization (i18n)
- **Target File**: `packages/core/locales/<lang-code>.json`
- **Estimated Time**: ~15-20 minutes
- **Instructions**:
  1. Copy `packages/core/locales/en.json` to your target locale code (e.g. `tl.json` for Tagalog, `es.json` for Spanish, `fr.json` for French).
  2. Translate all dictionary values while preserving placeholder tokens (`{model}`, `{count}`, `{time}`).
  3. Register the new language code in `packages/core/src/i18n/index.ts`.
  4. Run `pnpm test` to verify all required i18n keys are present.

---

### Path C: Adding a New Statusline Widget
- **Target File**: `packages/core/src/widgets/<widget-id>.ts`
- **Estimated Time**: ~30 minutes
- **Instructions**:
  1. Create a widget implementing the `Widget` interface:
     ```ts
     import type { Widget, RenderContext, FormattedBadge } from '../types';

     export const batteryWidget: Widget = {
       id: 'battery-status',
       name: 'Battery Level',
       category: 'system',
       description: 'Displays current laptop battery percentage and charging state',
       render(ctx: RenderContext): FormattedBadge {
         // Fast synchronous or cached probe
         return {
           text: '⚡ 85%',
           color: ctx.theme.colors.success
         };
       }
     };
     ```
  2. Register the widget in `packages/core/src/widgets/index.ts`.
  3. Run `pnpm test:render` to preview terminal output.

---

## 3. Developer Tooling & Ergonomics

Autonomous agents and contributors should use these standardized scripts:

| Command | Action | Purpose |
|---|---|---|
| `pnpm dev:tui` | Starts Ink TUI in mock mode | Develop and preview TUI dashboard without Antigravity CLI |
| `pnpm test:render` | Runs hook simulator | Tests ANSI rendering against sample JSON payloads |
| `pnpm typecheck` | `tsc --noEmit` | Runs static type analysis across all packages |
| `pnpm lint` | Biome / ESLint check | Verifies formatting and code standards |
| `pnpm test` | Vitest test runner | Runs all unit and integration test suites |
| `pnpm dev:site` | Starts Astro docs server | Local live preview of documentation website |

---

## 4. Pull Request & CI Quality Gates

Every Pull Request must pass the automated GitHub Actions workflow (`.github/workflows/ci.yml`):
1. **Type Check**: Zero TypeScript errors across all monorepo packages.
2. **Unit Tests**: All widget, theme, and syncer test suites pass.
3. **Docs Sync**: If markdown documentation in `docs/` is modified, verify `packages/site` builds cleanly.

---

## 5. Licensing & Project Governance

### 5.1 Project License
- **License**: `MIT License`
- **Identifier**: `SPDX-License-Identifier: MIT`
- **Rationale**: 
  - **Zero Barrier**: Familiar and straightforward for university students, educators, and community developers.
  - **Ecosystem Standard**: Matches the TypeScript / Node.js CLI ecosystem (`ink`, `commander`, `tsup`, `astro`).
  - **Tooling Interoperability**: Permits seamless integration into personal dotfiles, terminal environments, and enterprise development workflows without viral license constraints.

### 5.2 Relicensing, Contribution Copyright & Future Governance
1. **Historical Immutability (Irrevocability)**:
   - Any release, tag, or commit published under the MIT license remains permanently licensed under MIT terms.
2. **Future Evolution & Flexibility**:
   - The project maintainers retain the discretion to update or adopt complementary licenses (e.g., Apache 2.0 for explicit patent grants or MPL 2.0 for file-level copyleft) for future major versions if project scale warrants.
3. **Contributor Copyright & CLA-Free Workflow**:
   - Contributors retain copyright for their individual code contributions (themes, widgets, locales).
   - Inbound contributions are licensed under the standard MIT terms, keeping the contribution flow fast, transparent, and CLA-free.

