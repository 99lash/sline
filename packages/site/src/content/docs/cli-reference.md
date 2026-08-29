# CLI Reference

The `sline` command-line interface provides fast, scriptable subcommands for statusline configuration.

## Presets (`sline preset`)

```bash
# List all built-in and user presets
sline preset list

# Activate a named preset
sline preset use power-user

# Create a new preset from the current configuration
sline preset create my-preset [--force]

# Export a preset to a JSON file
sline preset export my-preset -o ./preset.json

# Import a preset from a JSON file
sline preset import ./preset.json [--name custom-name] [--force]
```

## Widgets (`sline widget`)

```bash
# List all configured widgets and status
sline widget list [--json]

# Enable specified widgets
sline widget enable model-name quota git-branch memory-usage

# Disable specified widgets
sline widget disable artifacts background-tasks

# Reorder widgets
sline widget reorder model-name quota git-branch memory-usage
```

## Theme (`sline theme`)

```bash
# List available color themes
sline theme

# Switch active theme
sline theme catppuccin-mocha
```

## Language (`sline lang`)

```bash
# View active language
sline lang

# Set language (en, zh-tw, ja, tl, es)
sline lang zh-tw
```

## Diagnostics & Preview (`sline doctor`, `sline preview`)

```bash
# Run system diagnostics and verify performance budget
sline doctor [--json]

# Render instant terminal preview
sline preview [--preset <name>] [--theme <name>] [--separator <sep>]
```
