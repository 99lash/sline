# Workshop Path B: Adding a Language Localization

- **Turnaround Time**: 15–20 minutes
- **Files Modified**: `packages/core/locales/`

## Step-by-Step Instructions

1. Copy `packages/core/locales/en.json` to your target language (e.g. `packages/core/locales/fr.json` for French or `de.json` for German).
2. Translate the values:
```json
{
  "widgets": {
    "model": "Modèle",
    "quota": "Quota",
    "context": "Contexte",
    "git": "Branche",
    "memory": "Mémoire"
  },
  "values": {
    "clean": "propre",
    "dirty": "modifié",
    "idle": "inactif",
    "thinking": "réflexion",
    "working": "travail"
  }
}
```
3. Import in `packages/core/src/i18n/loader.ts`.
4. Run tests: `pnpm test`.
