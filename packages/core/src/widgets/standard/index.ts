import type { WidgetDefinition } from '../../types/widget.js';
import { modelNameWidget } from './model.js';
import {
  quotaWidget,
  quotaResetCountdownWidget,
  quotaWeeklyWidget,
  quotaWeeklyCountdownWidget,
} from './quota.js';
import { contextUsedWidget, tokenCountWidget } from './context.js';
import { gitBranchWidget, vcsDirtyWidget, vcsTypeWidget } from './vcs.js';
import {
  memoryUsageWidget,
  sandboxStatusWidget,
  backgroundTasksWidget,
  cliVersionWidget,
} from './system.js';
import {
  agentStateWidget,
  agentProfileWidget,
  toolConfirmationWidget,
  pendingInputWidget,
  subagentsWidget,
  artifactsWidget,
  conversationIdWidget,
  modeWidget,
} from './agent.js';
import { accountEmailWidget, planTierWidget } from './account.js';
import { projectPathWidget, projectFullPathWidget } from './project.js';
import { newlineWidget, newlineAliasWidget } from './newline.js';

export * from './model.js';
export * from './quota.js';
export * from './context.js';
export * from './vcs.js';
export * from './system.js';
export * from './agent.js';
export * from './account.js';
export * from './project.js';
export * from './newline.js';

export const STANDARD_WIDGETS: WidgetDefinition[] = [
  // 1. Model
  modelNameWidget,
  // 2-5. Quota
  quotaWidget,
  quotaResetCountdownWidget,
  quotaWeeklyWidget,
  quotaWeeklyCountdownWidget,
  // 6-7. Context
  contextUsedWidget,
  tokenCountWidget,
  // 8-10. VCS
  gitBranchWidget,
  vcsDirtyWidget,
  vcsTypeWidget,
  // 11-14. System
  memoryUsageWidget,
  sandboxStatusWidget,
  backgroundTasksWidget,
  cliVersionWidget,
  // 15-22. Agent
  agentStateWidget,
  agentProfileWidget,
  toolConfirmationWidget,
  pendingInputWidget,
  subagentsWidget,
  artifactsWidget,
  conversationIdWidget,
  modeWidget,
  // 23-24. Account
  accountEmailWidget,
  planTierWidget,
  // 25-26. Project
  projectPathWidget,
  projectFullPathWidget,
  // Special Segment
  newlineWidget,
  newlineAliasWidget,
];
