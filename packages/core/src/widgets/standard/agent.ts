import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import { safeGetCount } from './system.js';
import {
  ANSI_BOLD,
  ANSI_RESET,
  getAgentStateColor,
  getCountColor,
  getCountColorHex,
  getModeColor,
  getToolConfirmationColor
} from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';

export const agentStateWidget: WidgetDefinition = {
  id: 'agent-state',
  displayName: 'Agent State',
  description: 'Active agent execution state (idle, thinking, working)',
  category: 'agent',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const state = context.meta?.agent_state || context.agent?.state || 'idle';
    const label = context.t('widgets.agent-state', 'Agent:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getAgentStateColor(state, context.theme);

    const rawText = `${label} ${state}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${state}${ANSI_RESET}`;

    return {
      id: 'agent-state',
      rawText,
      formattedText,
      label,
      value: state,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};

export const agentProfileWidget: WidgetDefinition = {
  id: 'agent-profile',
  displayName: 'Agent Profile',
  description: 'Active agent persona profile name',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    let profile = context.t('common.default', 'Default');
    const agent = context.meta?.agent || context.agent?.profile;
    if (typeof agent === 'string' && agent) profile = agent;
    else if (agent && typeof agent === 'object') {
      const a = agent as { display_name?: string; name?: string; id?: string; profile?: string };
      if (a.display_name) profile = a.display_name;
      else if (a.name) profile = a.name;
      else if (a.id) profile = a.id;
      else if (a.profile) profile = a.profile;
    }

    const label = context.t('widgets.agent-profile', 'Profile:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const infoColor = hexToAnsiFg(context.theme.palette.tier1);

    const rawText = `${label} ${profile}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${infoColor}${ANSI_BOLD}${profile}${ANSI_RESET}`;

    return {
      id: 'agent-profile',
      rawText,
      formattedText,
      label,
      value: profile,
      color: context.theme.palette.tier1,
      isEmpty: false,
    };
  },
};

export const toolConfirmationWidget: WidgetDefinition = {
  id: 'tool-confirmation',
  displayName: 'Tool Confirmation',
  description: 'Pending tool confirmation status badge',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const isPending = !!(context.meta?.tool_confirmation_pending ?? context.agent?.toolConfirmationPending);
    const confirmLabel = isPending
      ? context.t('toolConfirm.waiting', 'waiting')
      : context.t('toolConfirm.allClear', 'all clear');
    const label = context.t('widgets.tool-confirmation', 'Awaiting You:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getToolConfirmationColor(isPending, context.theme);
    const colorHex = isPending ? context.theme.palette.tier3 : context.theme.palette.tier2;

    const rawText = `${label} ${confirmLabel}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${confirmLabel}${ANSI_RESET}`;

    return {
      id: 'tool-confirmation',
      rawText,
      formattedText,
      label,
      value: confirmLabel,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const pendingInputWidget: WidgetDefinition = {
  id: 'pending-input',
  displayName: 'Pending Input',
  description: 'Count of queued user input messages',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const count = safeGetCount(
      context.meta?.pending_input_count ??
      context.meta?.pending_input ??
      context.meta?.pending_inputs ??
      context.agent?.pendingInputsCount ??
      context.systemMetrics?.pendingInputCount ??
      0
    );
    const label = context.t('widgets.pending-input', 'Queue:');
    const value = count.toString();
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getCountColor(count, context.theme);
    const colorHex = getCountColorHex(count, context.theme.palette);

    const rawText = `${label} ${value}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'pending-input',
      rawText,
      formattedText,
      label,
      value,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const subagentsWidget: WidgetDefinition = {
  id: 'subagents',
  displayName: 'Subagents',
  description: 'Count of active running subagents',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    let count = 0;
    const subs = context.meta?.subagents;
    if (Array.isArray(subs)) {
      count = subs.filter(s => {
        if (s && typeof s === 'object' && 'status' in s) {
          const status = (s as { status?: string }).status;
          return status !== 'completed' && status !== 'stopped' && status !== 'error';
        }
        return true;
      }).length;
    } else {
      count = safeGetCount(
        subs ??
        context.meta?.subagents_count ??
        context.meta?.active_subagents ??
        context.agent?.subagentsCount ??
        context.systemMetrics?.subagentsCount ??
        0
      );
    }

    const label = context.t('widgets.subagents', 'Subagents:');
    const value = count.toString();
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getCountColor(count, context.theme);
    const colorHex = getCountColorHex(count, context.theme.palette);

    const rawText = `${label} ${value}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'subagents',
      rawText,
      formattedText,
      label,
      value,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const artifactsWidget: WidgetDefinition = {
  id: 'artifacts',
  displayName: 'Artifacts Count',
  description: 'Cumulative count of session generated artifacts',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const count = safeGetCount(
      context.meta?.artifacts ??
      context.meta?.artifacts_count ??
      context.meta?.artifact_count ??
      context.agent?.artifactsCount ??
      context.systemMetrics?.artifactsCount ??
      0
    );
    const label = context.t('widgets.artifacts', 'Cumulative Outputs:');
    const value = count.toString();
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    const rawText = `${label} ${value}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'artifacts',
      rawText,
      formattedText,
      label,
      value,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};

export const conversationIdWidget: WidgetDefinition = {
  id: 'conversation-id',
  displayName: 'Conversation ID',
  description: 'Truncated 8-character conversation session identifier',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const rawId = context.meta?.conversation_id ?? context.systemMetrics?.conversationId ?? context.system?.conversationId ?? '';
    const cleanId = typeof rawId === 'string' ? rawId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) : '';
    const shortId = cleanId || context.t('common.unknown', 'Unknown');
    const label = context.t('widgets.conversation-id', 'Conv:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    const rawText = `${label} ${shortId}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${shortId}${ANSI_RESET}`;

    return {
      id: 'conversation-id',
      rawText,
      formattedText,
      label,
      value: shortId,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};

export const modeWidget: WidgetDefinition = {
  id: 'mode',
  displayName: 'Execution Mode',
  description: 'Agent execution mode (Default, Plan, Accept-Edits)',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const rawMode = context.meta?.cycle_mode ?? context.meta?.mode ?? context.agent?.mode;
    let modeVal = typeof rawMode === 'string' && rawMode.length > 0 ? rawMode : 'default';
    if (typeof modeVal === 'string' && modeVal.length > 0) {
      modeVal = modeVal.charAt(0).toUpperCase() + modeVal.slice(1);
    }
    const label = context.t('widgets.mode', 'Mode:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getModeColor(modeVal, context.theme);

    const rawText = `${label} ${modeVal}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${modeVal}${ANSI_RESET}`;

    return {
      id: 'mode',
      rawText,
      formattedText,
      label,
      value: modeVal,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};
