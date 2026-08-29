---
name: "Localization: Add a Language Translation"
about: "Propose or contribute a new language translation for sline"
title: "[I18N]: Add <Language Name> (<language-code>) translation"
labels: ["good first issue", "i18n", "contribution"]
assignees: []
---

### Localization Details

- **Language Name**: (e.g. Spanish, French, Tagalog, German, Japanese)
- **Language Code (IETF / ISO 639-1)**: (e.g. `es`, `fr`, `tl`, `de`, `ja`)

---

### Scope and Checklist

- [ ] Copied `packages/core/locales/en.json` to `packages/core/locales/<language-code>.json`.
- [ ] Translated all string keys into target language.
- [ ] Preserved all `{tokens}` (such as `{model}`, `{count}`, `{percent}`, `{time}`).
- [ ] Registered the locale in `packages/core/src/i18n/index.ts`.
- [ ] Ran `pnpm test` and all locale tests pass.
