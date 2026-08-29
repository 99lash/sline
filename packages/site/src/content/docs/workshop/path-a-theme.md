# Workshop Path A: Adding a Custom Color Theme

- **Turnaround Time**: 10–15 minutes
- **Files Modified**: `packages/core/src/themes/`

## Step-by-Step Instructions

1. Create a new file `packages/core/src/themes/cyberpunk.ts`:
```ts
import type { ThemeDefinition } from '../types/theme.js';

export const THEME_CYBERPUNK: ThemeDefinition = {
  name: 'cyberpunk',
  displayName: 'Cyberpunk 2077',
  author: 'Student Contributor',
  colors: {
    primary: '#ffe700',
    secondary: '#00f0ff',
    background: '#0a0a0f',
    text: '#ffffff',
    muted: '#71717a',
    error: '#ff003c',
    warning: '#fcee0a',
    success: '#00ff66',
    info: '#00f0ff',
    accent: '#ff0055'
  },
  percentageGrading: {
    tier100_75: '#00f0ff',
    tier74_50: '#00ff66',
    tier49_25: '#ffe700',
    tier24_0: '#ff003c'
  }
};
```

2. Register the export in `packages/core/src/themes/definitions.ts`.
3. Run tests: `pnpm test`.
4. Preview in TUI: `pnpm dev:tui`.
