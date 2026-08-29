---
name: "Widget: Add a Statusline Widget"
about: "Propose or contribute a new widget badge to sline"
title: "[WIDGET]: <Widget Name>"
labels: ["good first issue", "widget", "enhancement"]
assignees: []
---

### Widget Overview

- **Widget Name**: (e.g. `Battery Level`, `Network Ping`, `Node Version`, `Docker Status`)
- **Widget ID**: (e.g. `battery-status`, `network-ping`, `node-version`, `docker-status`)
- **Category**: [ ] `system`  [ ] `agent`  [ ] `git`  [ ] `environment`  [ ] `custom`
- **Description**: (What metric does this widget display in the statusline?)

---

### Implementation Checklist
- [ ] Render execution completes within performance budget (<5ms).
- [ ] Implements the `Widget` interface in `packages/core/src/widgets/<widget-id>.ts`.
- [ ] Registered in `packages/core/src/widgets/index.ts`.
- [ ] Tested with `pnpm test:render` and `pnpm test`.
