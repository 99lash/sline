import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import { ANSI_BOLD, ANSI_RESET, getVcsDirtyColor } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';
import { resolveWidgetStyle } from '../../formatters/meters.js';

export const gitBranchWidget: WidgetDefinition = {
  id: 'git-branch',
  displayName: 'Git Branch',
  description: 'Current active Git branch name',
  category: 'vcs',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const rawBranch = context.meta?.vcs?.branch || context.git?.branch || context.systemMetrics?.gitBranch || context.t('vcs.noVcs', 'No VC');
    const branch = typeof rawBranch === 'string' ? rawBranch : String(rawBranch ?? 'No VC');
    const branchColor = hexToAnsiFg(context.theme.palette.primary);
    const labelColor = hexToAnsiFg(context.theme.palette.label);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'git-branch',
        rawText: branch,
        formattedText: `${branchColor}${ANSI_BOLD}${branch}${ANSI_RESET}`,
        label: '',
        value: branch,
        color: context.theme.palette.primary,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.git-branch', 'Git:');
    const rawText = `${label} ${branch}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${branchColor}${ANSI_BOLD}${branch}${ANSI_RESET}`;

    return {
      id: 'git-branch',
      rawText,
      formattedText,
      label,
      value: branch,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};

export const vcsDirtyWidget: WidgetDefinition = {
  id: 'vcs-dirty',
  displayName: 'VCS Dirty Status',
  description: 'Clean / dirty workspace status indicator',
  category: 'vcs',
  defaultEnabled: true,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const isDirty = context.meta?.vcs?.dirty ?? context.git?.dirty ?? context.git?.isDirty ?? context.systemMetrics?.gitDirty ?? false;
    const glyph = isDirty ? '✗' : '✓';
    const dirtyLabel = isDirty ? context.t('vcs.dirty', 'dirty') : context.t('vcs.clean', 'clean');
    const value = `${glyph} ${dirtyLabel}`;
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const color = getVcsDirtyColor(isDirty, context.theme);
    const colorHex = isDirty ? context.theme.palette.tier4 : context.theme.palette.tier2;

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'vcs-dirty',
        rawText: value,
        formattedText: `${color}${ANSI_BOLD}${value}${ANSI_RESET}`,
        label: '',
        value,
        color: colorHex,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.vcs-dirty', 'Status:');
    const rawText = `${label} ${value}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${color}${ANSI_BOLD}${value}${ANSI_RESET}`;

    return {
      id: 'vcs-dirty',
      rawText,
      formattedText,
      label,
      value,
      color: colorHex,
      isEmpty: false,
    };
  },
};

export const vcsTypeWidget: WidgetDefinition = {
  id: 'vcs-type',
  displayName: 'VCS Type',
  description: 'Version control system type (git, jj, fig)',
  category: 'vcs',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const style = resolveWidgetStyle(context);
    const rawVcsType = context.meta?.vcs?.type || context.git?.vcsType || context.git?.type || 'git';
    const vcsType = typeof rawVcsType === 'string' ? rawVcsType : String(rawVcsType ?? 'git');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    if (style.labels === 'compact' || style.labels === 'none') {
      return {
        id: 'vcs-type',
        rawText: vcsType,
        formattedText: `${primaryColor}${ANSI_BOLD}${vcsType}${ANSI_RESET}`,
        label: '',
        value: vcsType,
        color: context.theme.palette.primary,
        isEmpty: false,
      };
    }

    const label = context.t('widgets.vcs-type', 'VCS:');
    const rawText = `${label} ${vcsType}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${vcsType}${ANSI_RESET}`;

    return {
      id: 'vcs-type',
      rawText,
      formattedText,
      label,
      value: vcsType,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};
