import type { WidgetDefinition } from '../../types/widget.js';
import { modelNameWidget } from './model.js';
import {
  quotaWidget,
  quotaResetCountdownWidget,
  quotaWeeklyWidget,
  quotaWeeklyCountdownWidget,
} from './quota.js';
import { contextUsedWidget, tokenCountWidget, sessionCostWidget } from './context.js';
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
  conversationTitleWidget,
  modeWidget,
  vimModeWidget,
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
  // 6-8. Context
  contextUsedWidget,
  tokenCountWidget,
  sessionCostWidget,
  // 9-11. VCS
  gitBranchWidget,
  vcsDirtyWidget,
  vcsTypeWidget,
  // 12-15. System
  memoryUsageWidget,
  sandboxStatusWidget,
  backgroundTasksWidget,
  cliVersionWidget,
  // 16-25. Agent
  agentStateWidget,
  agentProfileWidget,
  toolConfirmationWidget,
  pendingInputWidget,
  subagentsWidget,
  artifactsWidget,
  conversationIdWidget,
  conversationTitleWidget,
  modeWidget,
  vimModeWidget,
  // 26-27. Account
  accountEmailWidget,
  planTierWidget,
  // 28-29. Project
  projectPathWidget,
  projectFullPathWidget,
  // Special Segment
  newlineWidget,
  newlineAliasWidget,
];
