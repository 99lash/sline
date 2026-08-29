---
name: "Theme: Add a New Color Theme"
about: "Propose or submit a new visual color theme for sline"
title: "[THEME]: <Theme Name>"
labels: ["good first issue", "theme", "contribution"]
assignees: []
---

### Theme Information

- **Theme Name**: (e.g. `Synthwave 84`, `Nord Dark`, `Tokyo Night`)
- **Theme ID**: (e.g. `synthwave-84`, `nord-dark`, `tokyo-night`)

---

### Color Palette (Hex Codes)

```ts
export const myTheme: ThemeDefinition = {
  id: '<theme-id>',
  name: '<Theme Name>',
  colors: {
    primary: '#...',    // Main accent
    accent: '#...',     // Secondary highlights
    success: '#...',    // Success indicators
    warning: '#...',    // Warning states
    danger: '#...',     // Error states
    bg: '#...',         // Background tone
    text: '#...',       // Badge text
    subtle: '#...'      // Separators and borders
  }
};
```

---

### Checklist

- [ ] Read CONTRIBUTING.md.
- [ ] Theme implements the `ThemeDefinition` interface in `packages/core/src/themes/<theme-id>.ts`.
- [ ] Registered the theme in `packages/core/src/themes/index.ts`.
- [ ] Validated with `pnpm test` and previewed with `pnpm dev:tui`.
