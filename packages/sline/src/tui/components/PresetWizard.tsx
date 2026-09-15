import React, { useState } from 'react';
import { Box, Text, useInput, useStdout } from 'ink';
import {
  getAvailableLocales,
  BUILTIN_THEMES,
  SEPARATORS,
  applyPreset,
  type SupportedLocale,
  type SeparatorStyle,
  type PresetDefinition,
  type StyleConfig,
  type WidgetConfig,
  type SlineConfig
} from '@sline/core';
import {
  getCanonicalStandardWidgets,
  computeWidgetWindow,
  getWidgetDisplayMeta
} from './WidgetList.js';

export type PresetWizardStep =
  | 'name'
  | 'language'
  | 'widgets'
  | 'style'
  | 'separator'
  | 'theme'
  | 'review';

export const PRESET_WIZARD_STEPS: PresetWizardStep[] = [
  'name',
  'language',
  'widgets',
  'style',
  'separator',
  'theme',
  'review'
];

export const BUILTIN_PRESET_NAMES = ['default', 'minimal', 'power-user', 'quota-tracker'];

export function isBuiltinPreset(name: string): boolean {
  return BUILTIN_PRESET_NAMES.includes(name);
}

export function getNextWizardStep(current: PresetWizardStep): PresetWizardStep {
  const idx = PRESET_WIZARD_STEPS.indexOf(current);
  if (idx === -1 || idx >= PRESET_WIZARD_STEPS.length - 1) {
    return current;
  }
  return PRESET_WIZARD_STEPS[idx + 1]!;
}

export function getPrevWizardStep(current: PresetWizardStep): PresetWizardStep {
  const idx = PRESET_WIZARD_STEPS.indexOf(current);
  if (idx <= 0) {
    return current;
  }
  return PRESET_WIZARD_STEPS[idx - 1]!;
}

export function canSavePreset(options: {
  name: string;
  step: PresetWizardStep | string;
  widgets?: any[];
}): boolean {
  if (options.step !== 'review') return false;
  if (!options.name || typeof options.name !== 'string') return false;
  const trimmed = options.name.trim();
  if (trimmed.length === 0) return false;
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) return false;
  if (BUILTIN_PRESET_NAMES.includes(trimmed)) return false;
  if (Array.isArray(options.widgets)) {
    if (options.widgets.length === 0) return false;
    const hasEnabled = options.widgets.some(w =>
      typeof w === 'string' ? true : Boolean(w && (w.enabled === undefined || w.enabled))
    );
    if (!hasEnabled) return false;
  }
  return true;
}

export function deletePreset(
  config: SlineConfig,
  name: string
): { success: boolean; config: SlineConfig; error?: string } {
  if (isBuiltinPreset(name)) {
    return {
      success: false,
      config,
      error: `Cannot delete built-in preset "${name}".`
    };
  }

  if (!config.presets || !config.presets[name]) {
    return {
      success: false,
      config,
      error: `Preset "${name}" not found.`
    };
  }

  const updatedPresets = { ...config.presets };
  delete updatedPresets[name];

  const wasActive = config.activePreset === name;
  let updatedConfig: SlineConfig = {
    ...config,
    presets: updatedPresets,
    activePreset: wasActive ? 'default' : config.activePreset
  };

  if (wasActive) {
    try {
      updatedConfig = applyPreset(updatedConfig, 'default');
    } catch {
      // Ignore fallback failure
    }
  }

  return {
    success: true,
    config: updatedConfig
  };
}

export interface StyleChoice {
  label: string;
  style: StyleConfig;
}

export const STYLE_CHOICES: StyleChoice[] = [
  { label: 'Compact labels + Bar meter', style: { labels: 'compact', meter: 'bar' } },
  { label: 'Compact labels + Dots meter', style: { labels: 'compact', meter: 'dots' } },
  { label: 'Compact labels + Text percentage', style: { labels: 'compact', meter: 'text' } },
  { label: 'Verbose labels + Bar meter', style: { labels: 'verbose', meter: 'bar' } },
  { label: 'Verbose labels + Dots meter', style: { labels: 'verbose', meter: 'dots' } },
  { label: 'Verbose labels + Text percentage', style: { labels: 'verbose', meter: 'text' } },
  { label: 'No labels + Bar meter', style: { labels: 'none', meter: 'bar' } }
];

export interface PresetWizardProps {
  initialPresetName?: string;
  initialPreset?: Partial<PresetDefinition>;
  isEditing?: boolean;
  onSave: (name: string, preset: PresetDefinition) => void;
  onCancel: () => void;
  columns?: number;
}

export const PresetWizard: React.FC<PresetWizardProps> = ({
  initialPresetName = '',
  initialPreset,
  isEditing = false,
  onSave,
  onCancel,
  columns
}) => {
  const { stdout } = useStdout();
  const effectiveCols = columns ?? stdout?.columns ?? 80;
  const containerWidth = Math.min(78, Math.max(40, effectiveCols - 2));

  const [step, setStep] = useState<PresetWizardStep>('name');
  const [name, setName] = useState<string>(initialPresetName);
  const [nameError, setNameError] = useState<string | null>(null);

  const locales = getAvailableLocales();
  const [language, setLanguage] = useState<SupportedLocale>(() => {
    return (initialPreset?.language as SupportedLocale) || 'en';
  });

  const canonical = getCanonicalStandardWidgets();
  const [widgetItems, setWidgetItems] = useState<WidgetConfig[]>(() => {
    if (initialPreset?.widgets && initialPreset.widgets.length > 0) {
      const activeIds = new Set(
        initialPreset.widgets.map(w => (typeof w === 'string' ? w : w.id))
      );
      return canonical.map(std => ({
        id: std.id,
        enabled: activeIds.has(std.id)
      }));
    }
    // Default initial active set for new preset
    const defaultActive = new Set(['model-name', 'quota', 'context-used', 'git-branch', 'memory-usage']);
    return canonical.map(std => ({
      id: std.id,
      enabled: defaultActive.has(std.id)
    }));
  });

  const [styleIndex, setStyleIndex] = useState<number>(() => {
    if (initialPreset?.style) {
      const idx = STYLE_CHOICES.findIndex(
        c =>
          c.style.labels === initialPreset.style?.labels &&
          c.style.meter === initialPreset.style?.meter
      );
      if (idx >= 0) return idx;
    }
    return 0;
  });

  const separatorKeys = Object.keys(SEPARATORS) as SeparatorStyle[];
  const [separatorIndex, setSeparatorIndex] = useState<number>(() => {
    if (initialPreset?.separator) {
      const idx = separatorKeys.indexOf(initialPreset.separator as SeparatorStyle);
      if (idx >= 0) return idx;
    }
    return 0;
  });

  const themeKeys = Object.keys(BUILTIN_THEMES);
  const [themeIndex, setThemeIndex] = useState<number>(() => {
    if (initialPreset?.theme) {
      const idx = themeKeys.indexOf(initialPreset.theme);
      if (idx >= 0) return idx;
    }
    return 0;
  });

  const [selectedIndex, setSelectedIndex] = useState(0);

  useInput((input, key) => {
    if (key.escape) {
      if (step === 'name') {
        onCancel();
      } else {
        const prev = getPrevWizardStep(step);
        setStep(prev);
        // Restore the selection index to the saved value for the target step
        if (prev === 'language') {
          const langIdx = locales.indexOf(language);
          setSelectedIndex(langIdx >= 0 ? langIdx : 0);
        } else if (prev === 'style') {
          setSelectedIndex(styleIndex);
        } else if (prev === 'separator') {
          setSelectedIndex(separatorIndex);
        } else if (prev === 'theme') {
          setSelectedIndex(themeIndex);
        } else {
          setSelectedIndex(0);
        }
      }
      return;
    }

    if (step === 'name') {
      if (key.return) {
        const trimmed = name.trim();
        if (!trimmed) {
          setNameError('Preset name cannot be empty');
          return;
        }
        if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
          setNameError('Only letters, numbers, hyphens and underscores allowed (no spaces)');
          return;
        }
        if (isBuiltinPreset(trimmed)) {
          setNameError(`"${trimmed}" is a built-in preset name and cannot be used`);
          return;
        }
        setNameError(null);
        setStep('language');
        const langIdx = locales.indexOf(language);
        setSelectedIndex(langIdx >= 0 ? langIdx : 0);
        return;
      }
      if (key.backspace || key.delete) {
        setName(prev => prev.slice(0, -1));
        setNameError(null);
        return;
      }
      if (
        input &&
        !key.ctrl &&
        !key.meta &&
        !key.upArrow &&
        !key.downArrow &&
        !key.leftArrow &&
        !key.rightArrow
      ) {
        setName(prev => prev + input);
        setNameError(null);
      }
      return;
    }

    if (step === 'language') {
      if (key.upArrow || input === 'k') {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : locales.length - 1));
      } else if (key.downArrow || input === 'j') {
        setSelectedIndex(prev => (prev < locales.length - 1 ? prev + 1 : 0));
      } else if (key.return) {
        setLanguage(locales[selectedIndex] as SupportedLocale);
        setStep('widgets');
        setSelectedIndex(0);
      }
      return;
    }

    if (step === 'widgets') {
      if (key.upArrow || input === 'k') {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : widgetItems.length - 1));
      } else if (key.downArrow || input === 'j') {
        setSelectedIndex(prev => (prev < widgetItems.length - 1 ? prev + 1 : 0));
      } else if (input === ' ') {
        setWidgetItems(prev =>
          prev.map((w, idx) => (idx === selectedIndex ? { ...w, enabled: !w.enabled } : w))
        );
      } else if (key.return) {
        setStep('style');
        setSelectedIndex(styleIndex);
      }
      return;
    }

    if (step === 'style') {
      if (key.upArrow || input === 'k') {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : STYLE_CHOICES.length - 1));
      } else if (key.downArrow || input === 'j') {
        setSelectedIndex(prev => (prev < STYLE_CHOICES.length - 1 ? prev + 1 : 0));
      } else if (key.return) {
        setStyleIndex(selectedIndex);
        setStep('separator');
        setSelectedIndex(separatorIndex);
      }
      return;
    }

    if (step === 'separator') {
      if (key.upArrow || input === 'k') {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : separatorKeys.length - 1));
      } else if (key.downArrow || input === 'j') {
        setSelectedIndex(prev => (prev < separatorKeys.length - 1 ? prev + 1 : 0));
      } else if (key.return) {
        setSeparatorIndex(selectedIndex);
        setStep('theme');
        setSelectedIndex(themeIndex);
      }
      return;
    }

    if (step === 'theme') {
      if (key.upArrow || input === 'k') {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : themeKeys.length - 1));
      } else if (key.downArrow || input === 'j') {
        setSelectedIndex(prev => (prev < themeKeys.length - 1 ? prev + 1 : 0));
      } else if (key.return) {
        setThemeIndex(selectedIndex);
        setStep('review');
        setSelectedIndex(0);
      }
      return;
    }

    if (step === 'review') {
      if (key.return) {
        const enabledList = widgetItems.filter(w => w.enabled);
        if (!canSavePreset({ name: name.trim(), step: 'review', widgets: enabledList })) {
          setNameError('Cannot save: ensure valid name, non-builtin, and at least 1 enabled widget');
          return;
        }
        const finalPreset: PresetDefinition = {
          name: name.trim(),
          language,
          widgets: enabledList.map(w => w.id),
          style: STYLE_CHOICES[styleIndex]?.style || { labels: 'compact', meter: 'bar' },
          separator: separatorKeys[separatorIndex] as any,
          theme: themeKeys[themeIndex]
        };
        onSave(name.trim(), finalPreset);
      }
      return;
    }
  });

  const enabledWidgets = widgetItems.filter(w => w.enabled);
  const widgetWindow = computeWidgetWindow(widgetItems, selectedIndex, 6);

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="#57caff"
      paddingX={2}
      paddingY={1}
      width={containerWidth}
    >
      <Box marginBottom={1}>
        <Text bold color="#57caff">
          ✨ Preset Wizard {isEditing ? `(Editing: ${initialPresetName})` : '(New Preset)'}
        </Text>
      </Box>

      {step === 'name' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 1/7: Preset Name
          </Text>
          <Text color="gray">
            Enter a unique identifier for your statusline preset:
          </Text>
          <Box marginY={1}>
            <Text color="#57caff" bold>
              ❯ Name:{' '}
            </Text>
            <Text bold color="white">
              {name || ' '}
            </Text>
            <Text color="#57caff">_</Text>
          </Box>
          {nameError && (
            <Box marginBottom={1}>
              <Text color="#e06c75">{nameError}</Text>
            </Box>
          )}
          <Text color="gray">[Typing] Input Name  [Enter] Next  [Esc] Cancel</Text>
        </Box>
      )}

      {step === 'language' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 2/7: Choose Language
          </Text>
          <Box flexDirection="column" marginY={1}>
            {locales.map((loc, idx) => (
              <Text
                key={loc}
                color={idx === selectedIndex ? '#57caff' : 'gray'}
                bold={idx === selectedIndex}
              >
                {idx === selectedIndex ? '❯ ' : '  '}
                {loc}
              </Text>
            ))}
          </Box>
          <Text color="gray">[↑/↓] Navigate  [Enter] Next  [Esc] Back</Text>
        </Box>
      )}

      {step === 'widgets' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 3/7: Configure Widgets ({enabledWidgets.length} selected)
          </Text>
          <Text color="gray">
            Press [Space] to toggle active widgets:
          </Text>
          <Box flexDirection="column" marginY={1}>
            {widgetWindow.itemsAbove > 0 && (
              <Text color="#525252">  ... and {widgetWindow.itemsAbove} more widgets above</Text>
            )}
            {widgetWindow.visibleWidgets.map((w, localIdx) => {
              const globalIdx = widgetWindow.startIndex + localIdx;
              const isSelected = globalIdx === selectedIndex;
              const meta = getWidgetDisplayMeta(w);
              const check = w.enabled ? '[✓]' : '[ ]';
              return (
                <Text
                  key={w.id}
                  color={isSelected ? '#57caff' : w.enabled ? '#d4d4d4' : '#525252'}
                  bold={isSelected}
                >
                  {isSelected ? '❯ ' : '  '}
                  {check} {meta.name || w.id}
                </Text>
              );
            })}
            {widgetWindow.itemsBelow > 0 && (
              <Text color="#525252">  ... and {widgetWindow.itemsBelow} more widgets below</Text>
            )}
          </Box>
          <Text color="gray">[↑/↓] Navigate  [Space] Toggle  [Enter] Next  [Esc] Back</Text>
        </Box>
      )}

      {step === 'style' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 4/7: Widget Style Format
          </Text>
          <Box flexDirection="column" marginY={1}>
            {STYLE_CHOICES.map((choice, idx) => (
              <Text
                key={choice.label}
                color={idx === selectedIndex ? '#57caff' : 'gray'}
                bold={idx === selectedIndex}
              >
                {idx === selectedIndex ? '❯ ' : '  '}
                {choice.label}
              </Text>
            ))}
          </Box>
          <Text color="gray">[↑/↓] Navigate  [Enter] Next  [Esc] Back</Text>
        </Box>
      )}

      {step === 'separator' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 5/7: Badge Separator
          </Text>
          <Box flexDirection="column" marginY={1}>
            {separatorKeys.map((sep, idx) => (
              <Text
                key={sep}
                color={idx === selectedIndex ? '#57caff' : 'gray'}
                bold={idx === selectedIndex}
              >
                {idx === selectedIndex ? '❯ ' : '  '}
                {sep}
              </Text>
            ))}
          </Box>
          <Text color="gray">[↑/↓] Navigate  [Enter] Next  [Esc] Back</Text>
        </Box>
      )}

      {step === 'theme' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 6/7: Color Theme
          </Text>
          <Box flexDirection="column" marginY={1}>
            {themeKeys.map((th, idx) => (
              <Text
                key={th}
                color={idx === selectedIndex ? '#57caff' : 'gray'}
                bold={idx === selectedIndex}
              >
                {idx === selectedIndex ? '❯ ' : '  '}
                {th}
              </Text>
            ))}
          </Box>
          <Text color="gray">[↑/↓] Navigate  [Enter] Next  [Esc] Back</Text>
        </Box>
      )}

      {step === 'review' && (
        <Box flexDirection="column">
          <Text bold color="#5cdb6d">
            Step 7/7: Review & Save Preset
          </Text>
          <Box flexDirection="column" marginY={1}>
            <Text color="white">
              <Text bold color="#57caff">Preset Name: </Text>
              {name.trim()}
            </Text>
            <Text color="white">
              <Text bold color="#57caff">Language: </Text>
              {language}
            </Text>
            <Text color="white">
              <Text bold color="#57caff">Active Widgets ({enabledWidgets.length}): </Text>
              {enabledWidgets.map(w => w.id).join(', ') || 'none'}
            </Text>
            <Text color="white">
              <Text bold color="#57caff">Style: </Text>
              {STYLE_CHOICES[styleIndex]?.label}
            </Text>
            <Text color="white">
              <Text bold color="#57caff">Separator: </Text>
              {separatorKeys[separatorIndex]}
            </Text>
            <Text color="white">
              <Text bold color="#57caff">Theme: </Text>
              {themeKeys[themeIndex]}
            </Text>
          </Box>
          <Box marginTop={1}>
            <Text bold color="#ffd427">
              Press [Enter] to Save Preset, [Esc] to go back.
            </Text>
          </Box>
        </Box>
      )}
    </Box>
  );
};
