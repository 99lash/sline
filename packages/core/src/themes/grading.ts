import type { ThemeDefinition, ThemePalette } from '../types/theme.js';
import {
  RESET,
  BOLD,
  DIM,
  ITALIC,
  UNDERLINE,
  hexToAnsiFg,
  RGB
} from '../formatters/ansi.js';

export const ANSI_RESET = RESET;
export const ANSI_BOLD = BOLD;
export const ANSI_DIM = DIM;
export const ANSI_ITALIC = ITALIC;
export const ANSI_UNDERLINE = UNDERLINE;

export type { RGB };

/**
 * 4-Tier Percentage Color Grading:
 * - Tier 1 (100% - 75%): Theme Tier 1 (Blue/Cyan)
 * - Tier 2 (74% - 50%): Theme Tier 2 (Green)
 * - Tier 3 (49% - 25%): Theme Tier 3 (Yellow)
 * - Tier 4 (24% - 0%): Theme Tier 4 (Red)
 */
export function getPercentageColorHex(percentage: number, palette: ThemePalette): string {
  if (percentage >= 75) return palette.tier1;
  if (percentage >= 50) return palette.tier2;
  if (percentage >= 25) return palette.tier3;
  return palette.tier4;
}

export function getPercentageColor(percentage: number, theme: ThemeDefinition): string {
  return hexToAnsiFg(getPercentageColorHex(percentage, theme.palette));
}

/**
 * Count Color Grading:
 * - 0: Tier 1
 * - 1 - 2: Tier 2
 * - 3 - 4: Tier 3
 * - >= 5: Tier 4
 */
export function getCountColorHex(count: number, palette: ThemePalette): string {
  if (count === 0) return palette.tier1;
  if (count <= 2) return palette.tier2;
  if (count <= 4) return palette.tier3;
  return palette.tier4;
}

export function getCountColor(count: number, theme: ThemeDefinition): string {
  return hexToAnsiFg(getCountColorHex(count, theme.palette));
}

export function getVcsDirtyColor(dirty: boolean, theme: ThemeDefinition): string {
  return hexToAnsiFg(dirty ? theme.palette.tier4 : theme.palette.tier2);
}

export function getToolConfirmationColor(pending: boolean, theme: ThemeDefinition): string {
  return hexToAnsiFg(pending ? theme.palette.tier3 : theme.palette.tier2);
}

export function getAgentStateColor(state: string, theme: ThemeDefinition): string {
  const s = (typeof state === 'string' ? state : '').toLowerCase();
  if (s.includes('error') || s.includes('fail')) return hexToAnsiFg(theme.palette.tier4);
  if (s.includes('busy') || s.includes('run') || s.includes('think') || s.includes('work') || s.includes('tool')) {
    return hexToAnsiFg(theme.palette.tier3);
  }
  if (s.includes('idle') || s.includes('ready')) return hexToAnsiFg(theme.palette.tier2);
  return hexToAnsiFg(theme.palette.tier1);
}

export function getSandboxColor(enabled: boolean, allowNet: boolean, theme: ThemeDefinition): string {
  if (!enabled) return hexToAnsiFg(theme.palette.tier4);
  return hexToAnsiFg(allowNet ? theme.palette.tier3 : theme.palette.tier2);
}

export function getModeColor(mode: string, theme: ThemeDefinition): string {
  const m = (typeof mode === 'string' ? mode : '').toLowerCase();
  if (m === 'plan') return hexToAnsiFg(theme.palette.tier2);
  if (m === 'accept-edits') return hexToAnsiFg(theme.palette.tier3);
  return hexToAnsiFg(theme.palette.tier1);
}

export function getModelVendorColorHex(modelName: string, theme: ThemeDefinition): string {
  const lower = (typeof modelName === 'string' ? modelName : '').toLowerCase();
  if (lower.includes('claude')) return theme.vendorColors.claude;
  if (lower.includes('gemini') || /\b(neon|carbon|helium|hydrogen)\b/.test(lower)) {
    return theme.vendorColors.gemini;
  }
  if (lower.includes('gpt') || lower.includes('chatgpt') || lower.includes('openai')) {
    return theme.vendorColors.openai;
  }
  if (lower.includes('deepseek') && theme.vendorColors.deepseek) {
    return theme.vendorColors.deepseek;
  }
  if (lower.includes('qwen') && theme.vendorColors.qwen) {
    return theme.vendorColors.qwen;
  }
  return theme.palette.primary;
}

export function getModelVendorColor(modelName: string, theme: ThemeDefinition): string {
  return hexToAnsiFg(getModelVendorColorHex(modelName, theme));
}
