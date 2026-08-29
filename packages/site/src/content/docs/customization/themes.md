# Themes & 4-Tier Color Grading

`sline` supports 24-bit TrueColor ANSI rendering with dynamic percentage-based color grading.

## Built-In Themes

1. **Antigravity Neon** (`antigravity-neon`): Google DeepMind signature cyan, emerald, amber, and hot pink accents.
2. **Catppuccin Mocha** (`catppuccin-mocha`): Dark soothing pastel palette.
3. **Tokyo Night** (`tokyo-night`): Dark neon Japanese metropolis palette.
4. **Nord** (`nord`): Arctic, north-bluish palette.
5. **Minimal** (`minimal`): Subtle monochrome palette.

## 4-Tier Percentage Color Grading

Percentages (quota balance, context window space) are automatically styled across 4 thresholds:

- **100% – 75%**: Blue / Optimal
- **74% – 50%**: Green / Healthy
- **49% – 25%**: Yellow / Warning
- **24% – 0%**: Red / Critical

## Powerline & Glyph Separators

Supported separator styles:
- `slant`: Slanted Powerline glyph (``)
- `round`: Rounded bubble glyph (``)
- `bullet`: Bullet dot (`•`)
- `pipe`: Vertical pipe bar (`│`)
- `arrow`: Arrow head (`▶`)
- `ascii`: Standard dash (`--`)
