export type LanguageCode = 'en' | 'zh-tw' | 'ja' | 'tl' | 'es';

export type SeparatorType = 'pipe' | 'bullet' | 'slash' | 'dot' | 'none';

export type WrapMode = 'smart-wrap' | 'truncate' | 'none';

export interface WrappingConfig {
  mode: WrapMode;
  fallbackWidth: number;
  maxLines?: number;
}

export type StandardWidgetId =
  | 'model-name'
  | 'quota'
  | 'quota-reset-countdown'
  | 'quota-weekly'
  | 'quota-weekly-countdown'
  | 'context-used'
  | 'token-count'
  | 'git-branch'
  | 'vcs-dirty'
  | 'vcs-type'
  | 'memory-usage'
  | 'agent-state'
  | 'agent-profile'
  | 'sandbox-status'
  | 'tool-confirmation'
  | 'pending-input'
  | 'background-tasks'
  | 'subagents'
  | 'artifacts'
  | 'account-email'
  | 'plan-tier'
  | 'project-path'
  | 'project-full-path'
  | 'cli-version'
  | 'conversation-id'
  | 'mode'
  | 'newline'
  | 'n';

export type WidgetId = StandardWidgetId | (string & {});

export interface StyleConfig {
  labels?: 'compact' | 'verbose' | 'none';
  meter?: 'bar' | 'dots' | 'text';
  meterWidth?: number;
  showPercentage?: boolean;
}

export interface BaseWidgetConfig {
  id: WidgetId;
  enabled: boolean;
  label?: string;
  icon?: string;
  color?: string;
  bgColor?: string;
  style?: StyleConfig;
  separatorAfter?: string;
  [key: string]: unknown;
}

export interface StandardWidgetConfig extends BaseWidgetConfig {
  id: StandardWidgetId | string;
  type?: 'standard';
  showIcon?: boolean;
  showResetTimer?: boolean;
  compact?: boolean;
  format?: string;
}

export interface CommandWidgetConfig extends BaseWidgetConfig {
  type: 'command';
  command: string;
  timeoutMs?: number;
  intervalMs?: number;
  prefix?: string;
  suffix?: string;
}

export type WidgetConfig = StandardWidgetConfig | CommandWidgetConfig;

export interface PresetDefinition {
  name?: string;
  description?: string;
  theme?: string;
  separator?: SeparatorType;
  language?: LanguageCode;
  wrapping?: Partial<WrappingConfig>;
  style?: StyleConfig;
  widgets: (string | WidgetConfig)[];
}

export interface SlineConfig {
  $schema?: string;
  version: number;
  activePreset: string;
  language: LanguageCode;
  theme: string;
  separator: SeparatorType;
  style?: StyleConfig;
  wrapping: WrappingConfig;
  widgets: WidgetConfig[];
  presets: Record<string, PresetDefinition>;
}
