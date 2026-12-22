import { basename } from 'path';
import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import { ANSI_BOLD, ANSI_RESET } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';

export const projectPathWidget: WidgetDefinition = {
  id: 'project-path',
  displayName: 'Project Name',
  description: 'Basename folder of the active project workspace',
  category: 'project',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    let rawPath = '';
    if (typeof context.meta?.workspace?.current_dir === 'string' && context.meta.workspace.current_dir) {
      rawPath = context.meta.workspace.current_dir;
    } else if (typeof context.meta?.workspace?.project_dir === 'string' && context.meta.workspace.project_dir) {
      rawPath = context.meta.workspace.project_dir;
    } else if (typeof context.meta?.project?.path === 'string' && context.meta.project.path) {
      rawPath = context.meta.project.path;
    } else if (typeof context.systemMetrics?.projectPath === 'string' && context.systemMetrics.projectPath) {
      rawPath = context.systemMetrics.projectPath;
    } else if (typeof context.system?.projectPath === 'string' && context.system.projectPath) {
      rawPath = context.system.projectPath;
    } else {
      rawPath = process.cwd();
    }

    const projName = basename(rawPath) || rawPath;
    const label = context.t('widgets.project-path', 'Project:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    const rawText = `${label} ${projName}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${projName}${ANSI_RESET}`;

    return {
      id: 'project-path',
      rawText,
      formattedText,
      label,
      value: projName,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};

export const projectFullPathWidget: WidgetDefinition = {
  id: 'project-full-path',
  displayName: 'Project Full Path',
  description: 'Absolute path of the active project directory',
  category: 'project',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    let fullPath = '';
    if (typeof context.meta?.workspace?.current_dir === 'string' && context.meta.workspace.current_dir) {
      fullPath = context.meta.workspace.current_dir;
    } else if (typeof context.meta?.workspace?.project_dir === 'string' && context.meta.workspace.project_dir) {
      fullPath = context.meta.workspace.project_dir;
    } else if (typeof context.meta?.project?.path === 'string' && context.meta.project.path) {
      fullPath = context.meta.project.path;
    } else if (typeof context.systemMetrics?.projectFullPath === 'string' && context.systemMetrics.projectFullPath) {
      fullPath = context.systemMetrics.projectFullPath;
    } else if (typeof context.system?.projectFullPath === 'string' && context.system.projectFullPath) {
      fullPath = context.system.projectFullPath;
    } else {
      fullPath = process.cwd();
    }

    const label = context.t('widgets.project-full-path', 'Project Path:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    const rawText = `${label} ${fullPath}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${fullPath}${ANSI_RESET}`;

    return {
      id: 'project-full-path',
      rawText,
      formattedText,
      label,
      value: fullPath,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};
