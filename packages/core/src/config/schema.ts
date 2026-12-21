/**
 * schema.ts - JSON Schema definition for sline configuration
 */

export const SLINE_CONFIG_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'SlineConfig',
  description: 'Configuration schema for sline terminal statusline',
  type: 'object',
  required: ['version', 'activePreset', 'language', 'theme', 'separator', 'wrapping', 'widgets', 'presets'],
  properties: {
    $schema: {
      type: 'string',
      description: 'URI of the JSON schema'
    },
    version: {
      type: 'integer',
      enum: [1],
      description: 'Configuration file format version (must be 1)'
    },
    activePreset: {
      type: 'string',
      description: 'Name of the currently active preset'
    },
    language: {
      type: 'string',
      enum: ['en', 'zh-tw', 'ja', 'tl', 'es'],
      description: 'Active UI and widget localization language'
    },
    theme: {
      type: 'string',
      description: 'Active TrueColor color theme name'
    },
    separator: {
      type: 'string',
      enum: ['pipe', 'bullet', 'slash', 'dot', 'none'],
      description: 'Separator style between badges'
    },
    style: {
      type: 'object',
      description: 'Display style for labels and progress meters',
      properties: {
        labels: { type: 'string', enum: ['compact', 'verbose', 'none'] },
        meter: { type: 'string', enum: ['bar', 'dots', 'text'] },
        meterWidth: { type: 'integer', minimum: 1 },
        showPercentage: { type: 'boolean' }
      }
    },
    wrapping: {
      type: 'object',
      required: ['mode', 'fallbackWidth'],
      properties: {
        mode: {
          type: 'string',
          enum: ['smart-wrap', 'truncate', 'none'],
          description: 'Badge wrapping behavior when exceeding terminal width'
        },
        fallbackWidth: {
          type: 'integer',
          minimum: 20,
          description: 'Fallback width in columns if stdout column query fails'
        },
        maxLines: {
          type: 'integer',
          minimum: 1,
          description: 'Maximum number of statusline rows'
        }
      }
    },
    widgets: {
      type: 'array',
      description: 'Ordered list of widgets to display',
      items: {
        type: 'object',
        required: ['id', 'enabled'],
        properties: {
          id: {
            type: 'string',
            description: 'Widget identifier'
          },
          enabled: {
            type: 'boolean',
            description: 'Whether the widget is displayed'
          },
          type: {
            type: 'string',
            enum: ['standard', 'command'],
            description: 'Widget type'
          },
          label: {
            type: 'string',
            description: 'Custom label override'
          },
          color: {
            type: 'string',
            description: 'Custom color hex override (#RRGGBB)'
          },
          command: {
            type: 'string',
            description: 'Shell command for command-type widgets'
          },
          timeoutMs: {
            type: 'integer',
            description: 'Timeout in milliseconds for command execution'
          },
          prefix: {
            type: 'string',
            description: 'Prefix text before command output'
          },
          suffix: {
            type: 'string',
            description: 'Suffix text after command output'
          },
          showResetTimer: {
            type: 'boolean',
            description: 'Whether to show reset timer for quota widgets'
          },
          compact: {
            type: 'boolean',
            description: 'Compact display mode'
          },
          style: {
            type: 'object',
            properties: {
              labels: { type: 'string', enum: ['compact', 'verbose', 'none'] },
              meter: { type: 'string', enum: ['bar', 'dots', 'text'] },
              meterWidth: { type: 'integer', minimum: 1 },
              showPercentage: { type: 'boolean' }
            }
          },
          separatorAfter: {
            type: 'string'
          }
        }
      }
    },
    presets: {
      type: 'object',
      description: 'Dictionary of named preset configurations',
      additionalProperties: {
        type: 'object',
        required: ['widgets'],
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          theme: { type: 'string' },
          separator: {
            type: 'string',
            enum: ['pipe', 'bullet', 'slash', 'dot', 'none']
          },
          language: {
            type: 'string',
            enum: ['en', 'zh-tw', 'ja', 'tl', 'es']
          },
          wrapping: {
            type: 'object',
            properties: {
              mode: { type: 'string', enum: ['smart-wrap', 'truncate', 'none'] },
              fallbackWidth: { type: 'integer', minimum: 20 },
              maxLines: { type: 'integer', minimum: 1 }
            }
          },
          style: {
            type: 'object',
            properties: {
              labels: { type: 'string', enum: ['compact', 'verbose', 'none'] },
              meter: { type: 'string', enum: ['bar', 'dots', 'text'] },
              meterWidth: { type: 'integer', minimum: 1 },
              showPercentage: { type: 'boolean' }
            }
          },
          widgets: {
            type: 'array',
            items: {
              anyOf: [
                { type: 'string' },
                {
                  type: 'object',
                  required: ['id'],
                  properties: {
                    id: { type: 'string' },
                    enabled: { type: 'boolean' }
                  }
                }
              ]
            }
          }
        }
      }
    }
  }
};
