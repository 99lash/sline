export interface ColorGrading {
  excellent: string; // 100-75%
  good: string;      // 74-50%
  warning: string;   // 49-25%
  critical: string;  // 24-0%
}

export interface ThemePalette {
  tier1: string;       // 100-75% (e.g. #57caff)
  tier2: string;       // 74-50%  (e.g. #5cdb6d)
  tier3: string;       // 49-25%  (e.g. #ffd427)
  tier4: string;       // 24-0%   (e.g. #ff7daf)
  primary: string;     // Main brand color
  secondary: string;   // Secondary accent
  accent: string;      // Highlight / alert accent
  text: string;        // Text foreground
  label: string;       // Widget label foreground
  muted: string;       // Muted / separator color
  border: string;      // Panel / box border
  background?: string; // Terminal background
}

export interface ThemeVendorColors {
  claude: string;
  gemini: string;
  openai: string;
  deepseek?: string;
  qwen?: string;
}

export interface ThemeColors extends ThemePalette {
  grading: ColorGrading;
  surface?: string;
  vendors?: ThemeVendorColors;
}

export interface ThemeDefinition {
  name: string;
  displayName: string;
  description?: string;
  isDark?: boolean;
  palette: ThemePalette;
  vendorColors: ThemeVendorColors;
  colors?: ThemeColors;
}

export type SeparatorStyle = 'slant' | 'round' | 'bullet' | 'pipe' | 'arrow' | 'ascii' | 'none';

export interface SeparatorDefinition {
  name: SeparatorStyle;
  displayName: string;
  symbol: string;
  left: string;
  right: string;
  leftThin?: string;
  rightThin?: string;
}
