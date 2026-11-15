import type { WidgetDefinition, WidgetContext, WidgetRenderResult } from '../../types/widget.js';
import { ANSI_BOLD, ANSI_RESET } from '../../themes/grading.js';
import { hexToAnsiFg } from '../../formatters/ansi.js';

export const accountEmailWidget: WidgetDefinition = {
  id: 'account-email',
  displayName: 'Account Email',
  description: 'Authenticated user account email',
  category: 'account',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const email = context.quota?.accountEmail || context.meta?.email || context.meta?.account?.email || context.quotaCache?.email || context.t('common.unknown', 'Unknown');
    const label = context.t('widgets.account-email', 'Account:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    const rawText = `${label} ${email}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${email}${ANSI_RESET}`;

    return {
      id: 'account-email',
      rawText,
      formattedText,
      label,
      value: email,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};

export const planTierWidget: WidgetDefinition = {
  id: 'plan-tier',
  displayName: 'Plan Tier',
  description: 'Account subscription plan tier (Pro, Ultra, Free)',
  category: 'account',
  defaultEnabled: false,
  render: (context: WidgetContext): WidgetRenderResult => {
    const plan = context.quota?.planTier || context.meta?.plan_tier || context.meta?.account?.plan_tier || context.quotaCache?.planTier || context.t('common.unknown', 'Unknown');
    const label = context.t('widgets.plan-tier', 'Plan:');
    const labelColor = hexToAnsiFg(context.theme.palette.label);
    const primaryColor = hexToAnsiFg(context.theme.palette.primary);

    const rawText = `${label} ${plan}`;
    const formattedText = `${labelColor}${label}${ANSI_RESET} ${primaryColor}${ANSI_BOLD}${plan}${ANSI_RESET}`;

    return {
      id: 'plan-tier',
      rawText,
      formattedText,
      label,
      value: plan,
      color: context.theme.palette.primary,
      isEmpty: false,
    };
  },
};
