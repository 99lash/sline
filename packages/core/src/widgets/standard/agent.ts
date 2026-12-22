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
import { resolveWidgetStyle } from '../../formatters/meters.js';

export const agentStateWidget: WidgetDefinition = {
  id: 'agent-state',
  displayName: 'Agent State',
  description: 'Active agent execution state (idle, thinking, working)',
  category: 'agent',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const rawState = context.meta?.agent_state ?? context.agent?.state ?? 'idle';
    const state = typeof rawState === 'string'
      ? rawState
      : (typeof rawState === 'object' && rawState !== null && 'state' in rawState && typeof (rawState as any).state === 'string'
        ? (rawState as any).state
        : String(rawState ?? 'idle'));
    const color = getAgentStateColor(state, context.theme);
    const labelColor = hexToAnsiFg(context.theme.palette.label);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'agent-state',
        rawText: state,
        formattedText: `${color}${ANSI_BOLD}${state}${ANSI_RESET}`,
        label: '',
        value: state,
        color: context.theme.palette.primary,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.agent-state', 'Agent:');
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
    const style = resolveWidgetStyle(context);
    let profile = context.t('common.default', 'Default');
    const agent = context.meta?.agent ?? context.agent?.profile;
    if (typeof agent === 'string' && agent) {
      profile = agent;
    } else if (agent && typeof agent === 'object') {
      const a = agent as { display_name?: unknown; name?: unknown; id?: unknown; profile?: unknown };
      if (typeof a.display_name === 'string' && a.display_name) profile = a.display_name;
      else if (typeof a.name === 'string' && a.name) profile = a.name;
      else if (typeof a.id === 'string' && a.id) profile = a.id;
      else if (typeof a.profile === 'string' && a.profile) profile = a.profile;
      else profile = String(agent);
    } else if (agent !== undefined && agent !== null) {
      profile = String(agent);
    }

    const infoColor = hexToAnsiFg(context.theme.palette.tier1);
    const labelColor = hexToAnsiFg(context.theme.palette.label);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'agent-profile',
        rawText: profile,
        formattedText: `${infoColor}${ANSI_BOLD}${profile}${ANSI_RESET}`,
        label: '',
        value: profile,
        color: context.theme.palette.tier1,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.agent-profile', 'Profile:');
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
    const style = resolveWidgetStyle(context);
    const isPending = !!(context.meta?.tool_confirmation_pending ?? context.agent?.toolConfirmationPending);
    const confirmLabel = isPending
      ? context.t('toolConfirm.waiting', 'waiting')
      : context.t('toolConfirm.allClear', 'all clear');
    const color = getToolConfirmationColor(isPending, context.theme);
    const colorHex = isPending ? context.theme.palette.tier3 : context.theme.palette.tier2;
    const labelColor = hexToAnsiFg(context.theme.palette.label);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'tool-confirmation',
        rawText: confirmLabel,
        formattedText: `${color}${ANSI_BOLD}${confirmLabel}${ANSI_RESET}`,
        label: '',
        value: confirmLabel,
        color: colorHex,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.tool-confirmation', 'Awaiting You:');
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
    const style = resolveWidgetStyle(context);
    const count = safeGetCount(
      context.meta?.pending_input_count ??
      context.meta?.pending_input ??
      context.meta?.pending_inputs ??
      context.agent?.pendingInputsCount ??
      context.systemMetrics?.pendingInputCount ??
      0
    );
    const value = count.toString();
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getCountColor(count, context.theme);
    const colorHex = getCountColorHex(count, context.theme.palette);

    let label = '';
    if (style.labels === 'compact') {
      label = 'queue';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.pending-input', 'Queue:');
    }

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${value}${ANSI_RESET}`
      : `${color}${ANSI_BOLD}${value}${ANSI_RESET}`;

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
    const style = resolveWidgetStyle(context);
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

    const value = count.toString();
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getCountColor(count, context.theme);
    const colorHex = getCountColorHex(count, context.theme.palette);

    let label = '';
    if (style.labels === 'compact') {
      label = 'subagents';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.subagents', 'Subagents:');
    }

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${value}${ANSI_RESET}`
      : `${color}${ANSI_BOLD}${value}${ANSI_RESET}`;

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
    const style = resolveWidgetStyle(context);
    const count = safeGetCount(
      context.meta?.artifacts ??
      context.meta?.artifacts_count ??
      context.meta?.artifact_count ??
      context.agent?.artifactsCount ??
      context.systemMetrics?.artifactsCount ??
      0
    );
    const value = count.toString();
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    let label = '';
    if (style.labels === 'compact') {
      label = 'artifacts';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.artifacts', 'Cumulative Outputs:');
    }

    const rawText = label ? `${label} ${value}` : value;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${value}${ANSI_RESET}`
      : `${primaryColor}${ANSI_BOLD}${value}${ANSI_RESET}`;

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
    const style = resolveWidgetStyle(context);
    const rawId = context.meta?.conversation_id ?? context.systemMetrics?.conversationId ?? context.system?.conversationId ?? '';
    const cleanId = typeof rawId === 'string' ? rawId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) : '';
    const shortId = cleanId || context.t('common.unknown', 'Unknown');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    let label = '';
    if (style.labels === 'compact') {
      label = 'conv';
    } else if (style.labels === 'verbose') {
      label = context.t('widgets.conversation-id', 'Conv:');
    }

    const rawText = label ? `${label} ${shortId}` : shortId;
    const formattedText = label
      ? `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${shortId}${ANSI_RESET}`
      : `${primaryColor}${ANSI_BOLD}${shortId}${ANSI_RESET}`;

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
    const style = resolveWidgetStyle(context);
    const rawMode = context.meta?.cycle_mode ?? context.meta?.mode ?? context.agent?.mode;
    let modeVal = typeof rawMode === 'string' && rawMode.length > 0
      ? rawMode
      : (typeof rawMode === 'object' && rawMode !== null ? 'default' : String(rawMode ?? 'default'));
    if (typeof modeVal === 'string' && modeVal.length > 0) {
      modeVal = modeVal.charAt(0).toUpperCase() + modeVal.slice(1);
    }
    const color = getModeColor(modeVal, context.theme);
    const labelColor = hexToAnsiFg(context.theme.palette.label);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'mode',
        rawText: modeVal,
        formattedText: `${color}${ANSI_BOLD}${modeVal}${ANSI_RESET}`,
        label: '',
        value: modeVal,
        color: context.theme.palette.primary,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.mode', 'Mode:');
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

export const vimModeWidget: WidgetDefinition = {
  id: 'vim-mode',
  displayName: 'Vim Mode',
  description: 'Active Vim editor mode when enabled in CLI',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const vimMode = context.meta?.vim?.mode;
    if (typeof vimMode !== 'string' || !vimMode.trim()) {
      return {
        id: 'vim-mode',
        rawText: '',
        formattedText: '',
        label: '',
        value: '',
        color: context.theme.palette.primary,
        isEmpty: true,
      };
    }

    const style = resolveWidgetStyle(context);
    const value = vimMode.trim();
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const infoColor = hexToAnsiFg(context.theme.palette.tier1);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'vim-mode',
        rawText: value,
        formattedText: `${infoColor}${ANSI_BOLD}${value}${ANSI_RESET}`,
        label: '',
        value,
        color: context.theme.palette.tier1,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.vim-mode', 'Vim:');
    const rawText = `${label} ${value}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${infoColor}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'vim-mode',
      rawText,
      formattedText,
      label,
      value,
      color: context.theme.palette.tier1,
      isEmpty: false,
    };
  },
};

export const conversationTitleWidget: WidgetDefinition = {
  id: 'conversation-title',
  displayName: 'Conversation Title',
  description: 'Active conversation title truncated for compact display',
  category: 'agent',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const rawTitle = context.meta?.conversation_title;
    if (typeof rawTitle !== 'string' || !rawTitle.trim()) {
      return {
        id: 'conversation-title',
        rawText: '',
        formattedText: '',
        label: '',
        value: '',
        color: context.theme.palette.primary,
        isEmpty: true,
      };
    }

    const style = resolveWidgetStyle(context);
    const trimmed = rawTitle.trim();
    const value = trimmed.length > 32 ? `${trimmed.slice(0, 31)}…` : trimmed;
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'conversation-title',
        rawText: value,
        formattedText: `${primaryColor}${ANSI_BOLD}${value}${ANSI_RESET}`,
        label: '',
        value,
        color: context.theme.palette.primary,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.conversation-title', 'Title:');
    const rawText = `${label} ${value}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'conversation-title',
      rawText,
      formattedText,
      label,
      value,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};
