import type { PresetDefinition } from '../types/config.js';

export const BUILTIN_PRESETS: Record<string, PresetDefinition> = {
  default: {
    name: 'Default',
    description: 'Balanced statusline with model, quota, context, git, and memory',
    theme: 'antigravity-neon',
    separator: 'pipe',
    style: { labels: 'compact', meter: 'bar' },
    language: 'en',
    wrapping: { mode: 'smart-wrap', fallbackWidth: 80 },
    widgets: [
      { id: 'model-name', enabled: true },
      { id: 'quota', enabled: true, showResetTimer: true },
      { id: 'context-used', enabled: true },
      { id: 'git-branch', enabled: true },
      { id: 'vcs-dirty', enabled: true },
      { id: 'memory-usage', enabled: true }
    ]
  },
  minimal: {
    name: 'Minimal',
    description: 'Clean, distraction-free footer with essential model, quota, and branch',
    theme: 'minimal',
    separator: 'bullet',
    style: { labels: 'compact', meter: 'text' },
    language: 'en',
    wrapping: { mode: 'smart-wrap', fallbackWidth: 80 },
    widgets: [
      { id: 'model-name', enabled: true },
      { id: 'quota', enabled: true, showResetTimer: false },
      { id: 'git-branch', enabled: true }
    ]
  },
  'power-user': {
    name: 'Power User',
    description: 'Comprehensive monitoring with subagents, tasks, tokens, and agent state',
    theme: 'antigravity-neon',
    separator: 'pipe',
    style: { labels: 'compact', meter: 'bar' },
    language: 'en',
    wrapping: { mode: 'smart-wrap', fallbackWidth: 80 },
    widgets: [
      { id: 'model-name', enabled: true },
      { id: 'agent-state', enabled: true },
      { id: 'quota', enabled: true, showResetTimer: true },
      { id: 'quota-reset-countdown', enabled: true },
      { id: 'quota-weekly', enabled: true },
      { id: 'quota-weekly-countdown', enabled: true },
      { id: 'context-used', enabled: true },
      { id: 'token-count', enabled: true },
      { id: 'git-branch', enabled: true },
      { id: 'vcs-dirty', enabled: true },
      { id: 'subagents', enabled: true },
      { id: 'background-tasks', enabled: true },
      { id: 'memory-usage', enabled: true }
    ]
  },
  'quota-tracker': {
    name: 'Quota Tracker',
    description: 'Dedicated quota and subscription monitor with reset countdowns and pool usage',
    theme: 'antigravity-neon',
    separator: 'pipe',
    style: { labels: 'compact', meter: 'dots' },
    language: 'en',
    wrapping: { mode: 'smart-wrap', fallbackWidth: 80 },
    widgets: [
      { id: 'model-name', enabled: true },
      { id: 'quota', enabled: true, showResetTimer: true },
      { id: 'quota-reset-countdown', enabled: true },
      { id: 'quota-weekly', enabled: true },
      { id: 'quota-weekly-countdown', enabled: true },
      { id: 'plan-tier', enabled: true },
      { id: 'account-email', enabled: true }
    ]
  }
};
