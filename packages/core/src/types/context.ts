import type { SlineConfig } from './config.js';

export interface OrchestratorConfig {
  planner?: string;
  executor?: string;
}

export interface QuotaPoolEntry {
  pool: 'gemini' | '3p';
  label: string;
  remaining_percentage: number;
  reset_time?: string;
  refreshes_in?: string;
  disabled?: boolean;
  remaining_amount?: number;
}

export interface ModelQuotaSnapshot {
  remaining_percentage: number;
  refreshes_in?: string;
  reset_time?: string;
  disabled?: boolean;
  remaining_amount?: number;
}

export interface WeeklyQuotaSnapshot {
  remaining_percentage: number;
  refreshes_in?: string;
  reset_time?: string;
  disabled?: boolean;
  remaining_amount?: number;
}

export interface QuotaCacheData {
  updatedAt?: number;
  email?: string;
  planTier?: string;
  models?: Record<string, ModelQuotaSnapshot>;
  weekly?: Record<string, WeeklyQuotaSnapshot>;
  [key: string]: unknown;
}

export interface SystemMetrics {
  rssMemoryMB?: number;
  processRssBytes?: number;
  processRssMb?: number;
  gitBranch?: string;
  gitDirty?: boolean;
  cliVersion?: string;
  conversationId?: string;
  projectPath?: string;
  projectFullPath?: string;
  pendingInputCount?: number;
  backgroundTasksCount?: number;
  subagentsCount?: number;
  artifactsCount?: number;
}

export interface ModelInfo {
  id?: string;
  name?: string;
  displayName?: string;
  display_name?: string;
  vendor?: string;
  family?: string;
  effort?: string;
}

export interface QuotaSnapshot {
  availablePercentage: number;
  resetTimestampMs?: number;
  resetCountdownHuman?: string;
  weeklyPercentageGemini?: number;
  weeklyPercentage3p?: number;
  weeklyResetCountdownHuman?: string;
  planTier?: 'Free' | 'Pro' | 'Ultra' | string;
  accountEmail?: string;
  updatedAtMs?: number;
  entries?: QuotaPoolEntry[];
  weeklyEntries?: QuotaPoolEntry[];
}

export interface SessionMetrics {
  contextUsedPercentage?: number;
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  contextWindowSize?: number;
}

export interface GitInfo {
  branch?: string;
  isDirty?: boolean;
  dirty?: boolean;
  vcsType?: 'git' | 'jj' | 'fig' | 'none' | string;
  type?: string;
  detached?: boolean;
  commitHash?: string;
}

export interface AgentMetrics {
  state?: 'idle' | 'thinking' | 'working' | 'tool_use' | string;
  profile?: string;
  sandbox?: 'off' | 'on (net)' | 'on (no-net)' | string;
  toolConfirmationPending?: boolean;
  pendingInputsCount?: number;
  backgroundTasksCount?: number;
  subagentsCount?: number;
  artifactsCount?: number;
  mode?: 'Default' | 'Plan' | 'Accept-Edits' | string;
}

export interface AgenticSessionMeta {
  terminal_width?: number;
  spread?: boolean;
  conversation_id?: string;
  version?: string;
  cycle_mode?: string;
  mode?: string;
  agent_state?: string;
  tool_confirmation_pending?: boolean;
  pending_input_count?: number;
  pending_input?: number;
  pending_inputs?: number;
  background_tasks?: number | Array<unknown>;
  background_tasks_count?: number;
  background_jobs?: number;
  task_count?: number;
  conversation_title?: string;
  transcript_path?: string;
  product?: string;
  exceeds_200k_tokens?: boolean;
  subagents?: number | Array<{ status?: string; [key: string]: unknown }>;
  subagents_count?: number;
  active_subagents?: number;
  artifacts?: number | Array<unknown>;
  artifacts_count?: number;
  artifact_count?: number;
  model?: ModelInfo;
  orchestrator?: OrchestratorConfig;
  workspace?: {
    current_dir?: string;
    project_dir?: string;
  };
  vim?: {
    mode?: string;
  };
  cost?: {
    total_usd?: number;
    subagent_usd?: number;
    estimated?: boolean;
  };
  account?: {
    email?: string;
    plan_tier?: string;
  };
  email?: string;
  plan_tier?: string;
  quota?: Record<string, {
    remaining_fraction?: number;
    remaining_percentage?: number;
    remaining_amount?: number;
    disabled?: boolean;
    reset_time?: string;
    reset_in_seconds?: number;
    [key: string]: unknown;
  }>;
  project?: {
    path?: string;
    name?: string;
  };
  vcs?: GitInfo;
  sandbox?: {
    enabled?: boolean;
    allow_network?: boolean;
  };
  context_window?: {
    total_input_tokens?: number;
    total_output_tokens?: number;
    used_percentage?: number;
    remaining_percentage?: number;
    context_window_size?: number;
    current_usage?: {
      input_tokens?: number;
      output_tokens?: number;
      cache_creation_input_tokens?: number;
      cache_read_input_tokens?: number;
    } | null;
  };
  agent?: string | {
    id?: string;
    name?: string;
    display_name?: string;
    profile?: string;
  };
  [key: string]: unknown;
}

export interface RenderContext {
  meta?: AgenticSessionMeta;
  quotaCache?: QuotaCacheData | null;
  systemMetrics?: SystemMetrics;
  model?: ModelInfo;
  quota?: QuotaSnapshot;
  orchestrator?: OrchestratorConfig;
  metrics?: SessionMetrics;
  git?: GitInfo;
  agent?: AgentMetrics;
  system?: SystemMetrics;
  config?: SlineConfig;
  terminalWidth?: number;
}
