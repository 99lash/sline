# Installation Guide

`sline` supports multiple installation and execution methods tailored to your workflow.

## 1. Global Installation via Package Managers

### Using npm
```bash
npm install -g sline
```

### Using pnpm
```bash
pnpm add -g sline
```

### Using bun
```bash
bun add -g sline
```

## 2. Zero-Install Instant Run

For one-off adjustments or ephemeral environments:
```bash
npx sline
# or
pnpm dlx sline
# or
bunx sline
```

## 3. Headless & Automated CI Setup

For devcontainers, Dockerfiles, and dotfiles automation scripts:

```bash
# Non-interactive initialization with defaults
sline init --yes

# With explicit options
sline init --yes --preset power-user --theme tokyo-night --lang zh-tw
```

## 4. Requirements & Compatibility

- **Node.js**: Version `>= 18.0.0`
- **Supported Terminals**:
  - Google Antigravity CLI (`agy`) [Primary]
  - Claude Code (`claude`) [Adapter Ready]
- **Operating Systems**: macOS, Linux, Windows (PowerShell / WSL)
