# Student Workshop Curriculum: "Seminars & Workshops in IT Trends 2027"

Welcome to the **sline** hands-on open-source contribution workshop. This curriculum is designed for university CS students to experience real-world open-source contributions in under 30 minutes.

## Workshop Objectives

1. Understand monorepo architecture with `pnpm` workspaces.
2. Experience dual-tier architecture and performance budgeting for prompt hooks.
3. Implement, test, and submit a real open-source contribution Pull Request.

## Choose Your Contribution Path

| Path | Difficulty | Estimated Time | Scope |
|---|---|---|---|
| [**Path A: Create a Custom Color Theme**](./path-a-theme.md) | Beginner | 10–15 min | Define TrueColor palettes and 4-tier grading |
| [**Path B: Add a New Language Localization**](./path-b-locale.md) | Beginner | 15–20 min | Translate JSON locale dictionaries |
| [**Path C: Build a Statusline Widget**](./path-c-widget.md) | Intermediate | 20–30 min | Implement metric extraction and badge formatting |

## Quality Gate Checklist

Before opening your pull request, ensure:
```bash
pnpm typecheck  # 0 TypeScript errors
pnpm test       # All unit tests pass
pnpm build      # Monorepo packages build cleanly
```
