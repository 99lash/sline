// Comprehensive test fixtures for all 94 features

export const mockAntigravityPayload = {
  version: "1.2.0",
  terminal_width: 120,
  conversation_id: "a47e53c5-0aaf-4101-9493-6bc4e6e4ba3a",
  cycle_mode: "plan",
  agent_state: "working",
  tool_confirmation_pending: false,
  pending_input_count: 0,
  background_tasks: 1,
  subagents: [
    { id: "survey_spec_miner_1", status: "running" }
  ],
  artifacts: 3,
  model: {
    id: "gemini-3.5-flash",
    display_name: "Gemini 3.5 Flash (High)"
  },
  agent: {
    name: "Teamwork",
    display_name: "Teamwork Specialist"
  },
  account: {
    email: "developer@example.com",
    plan_tier: "Pro"
  },
  project: {
    path: "/home/ash/Documents/projects/sline"
  },
  vcs: {
    type: "git",
    branch: "main",
    dirty: false
  },
  sandbox: {
    enabled: true,
    allow_network: false
  },
  context_window: {
    total_input_tokens: 45200,
    total_output_tokens: 1200,
    used_percentage: 4.3,
    context_window_size: 1048576
  }
};

export const mockClaudePayload = {
  version: "1.0.0",
  terminal_width: 80,
  conversation_id: "7f8b9c0d-1122-3344-5566-778899aabbcc",
  cycle_mode: "accept-edits",
  agent_state: "tool_use",
  tool_confirmation_pending: true,
  pending_input_count: 2,
  background_tasks: 3,
  subagents: [
    { id: "builder_1", status: "running" },
    { id: "reviewer_1", status: "running" }
  ],
  artifacts: 12,
  model: {
    id: "claude-3-7-sonnet",
    display_name: "Claude 3.7 Sonnet"
  },
  agent: {
    name: "Claude",
    display_name: "Claude Code Assistant"
  },
  account: {
    email: "enterprise-user@corp.internal",
    plan_tier: "Ultra"
  },
  project: {
    path: "/home/ash/Documents/projects/sline"
  },
  vcs: {
    type: "git",
    branch: "feature/fast-hook",
    dirty: true
  },
  sandbox: {
    enabled: true,
    allow_network: true
  },
  context_window: {
    total_input_tokens: 185000,
    total_output_tokens: 14000,
    used_percentage: 78.5,
    context_window_size: 200000
  }
};

export const mockQuotaCache = {
  models: {
    gemini35flashhigh: {
      name: "Gemini 3.5 Flash (High)",
      remaining_percentage: 86.5,
      reset_time: "2026-08-30T02:15:00Z",
      refreshes_in: "2h 15m"
    },
    claude37sonnet: {
      name: "Claude 3.7 Sonnet",
      remaining_percentage: 92.0,
      reset_time: "2026-08-30T04:00:00Z",
      refreshes_in: "3h 55m"
    }
  },
  weekly: {
    gemini: {
      remaining_percentage: 78.0,
      reset_time: "2026-09-04T00:00:00Z",
      refreshes_in: "5d"
    },
    "3p": {
      remaining_percentage: 65.0,
      reset_time: "2026-09-04T00:00:00Z",
      refreshes_in: "5d"
    }
  },
  updatedAt: Date.now(),
  email: "developer@example.com",
  planTier: "Pro",
  planStatus: {}
};

export const mockLowQuotaCache = {
  models: {
    gemini35flashhigh: {
      name: "Gemini 3.5 Flash (High)",
      remaining_percentage: 15.0,
      reset_time: "2026-08-30T00:30:00Z",
      refreshes_in: "25m"
    }
  },
  weekly: {
    gemini: {
      remaining_percentage: 12.0,
      reset_time: "2026-08-31T00:00:00Z",
      refreshes_in: "1d"
    }
  },
  updatedAt: Date.now(),
  email: "developer@example.com",
  planTier: "Pro",
  planStatus: {}
};

export const mockDefaultConfig = {
  $schema: "https://raw.githubusercontent.com/99lash/sline/main/packages/core/schema.json",
  version: 1,
  activePreset: "default",
  language: "en",
  theme: "antigravity-neon",
  separator: "slant",
  wrapping: {
    mode: "smart-wrap",
    fallbackWidth: 80
  },
  widgets: [
    { id: "model-name", enabled: true },
    { id: "quota", enabled: true, showResetTimer: true },
    { id: "quota-reset-countdown", enabled: true },
    { id: "context-used", enabled: true },
    { id: "git-branch", enabled: true },
    { id: "vcs-dirty", enabled: true },
    { id: "memory-usage", enabled: true }
  ],
  presets: {
    minimal: {
      theme: "minimal",
      separator: "bullet",
      widgets: ["model-name", "quota", "git-branch"]
    },
    "power-user": {
      theme: "antigravity-neon",
      separator: "slant",
      widgets: [
        "model-name",
        "agent-state",
        "quota",
        "quota-reset-countdown",
        "context-used",
        "token-count",
        "git-branch",
        "vcs-dirty",
        "subagents",
        "background-tasks",
        "memory-usage"
      ]
    },
    "quota-tracker": {
      theme: "tokyo-night",
      separator: "round",
      widgets: [
        "model-name",
        "quota",
        "quota-reset-countdown",
        "quota-weekly",
        "quota-weekly-countdown",
        "account-email",
        "plan-tier"
      ]
    }
  }
};

export const themes = [
  "antigravity-neon",
  "catppuccin-mocha",
  "tokyo-night",
  "nord",
  "minimal"
];

export const separators = [
  "slant",
  "round",
  "bullet",
  "pipe",
  "arrow",
  "ascii"
];

export const languages = [
  "en",
  "zh-tw",
  "ja",
  "tl",
  "es"
];

export const standardWidgets = [
  "model-name",
  "quota",
  "quota-reset-countdown",
  "quota-weekly",
  "quota-weekly-countdown",
  "context-used",
  "token-count",
  "git-branch",
  "vcs-dirty",
  "vcs-type",
  "memory-usage",
  "agent-state",
  "agent-profile",
  "sandbox-status",
  "tool-confirmation",
  "pending-input",
  "background-tasks",
  "subagents",
  "artifacts",
  "account-email",
  "plan-tier",
  "project-path",
  "project-full-path",
  "cli-version",
  "conversation-id",
  "mode"
];
