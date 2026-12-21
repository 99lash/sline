import React, { useState, useEffect, useRef } from 'react';
import { Box, Text, useInput } from 'ink';
import {
  getAvailableLocales,
  BUILTIN_THEMES,
  BUILTIN_PRESETS,
  SEPARATORS,
  applyPreset,
  type SupportedLocale,
  type SeparatorStyle,
  type SeparatorType,
  type PresetDefinition,
  type StyleConfig,
  type WidgetConfig,
  type SlineConfig
} from '@sline/core';
import {
  WidgetList,
  orderWidgetsEnabledFirst
} from './WidgetList.js';
import { SelectionList, type SelectionItem } from './SelectionList.js';

export type PresetWizardStep =
  | 'hub'
  | 'name'
  | 'widgets'
  | 'style'
  | 'separator'
  | 'theme'
  | 'language';

export type PresetEditorMode = 'new' | 'edit' | 'customize';

export const HUB_FIELDS = [
  'name',
  'widgets',
  'style',
  'separator',
  'theme',
  'language'
] as const;

export type HubField = (typeof HUB_FIELDS)[number];

export const BUILTIN_PRESET_NAMES = Object.keys(BUILTIN_PRESETS);

export function isBuiltinPreset(name: string): boolean {
  return BUILTIN_PRESET_NAMES.includes(name);
}

/**
 * Generates a unique custom preset name derived from a built-in preset name
 * (e.g. "quota-tracker-custom", "quota-tracker-custom-2", ...).
 */
export function generateCustomPresetName(
  baseName: string,
  existingNames: string[] = []
): string {
  const taken = new Set([...BUILTIN_PRESET_NAMES, ...existingNames]);
  const cleanBase = baseName.trim() || 'preset';
  const firstCandidate = `${cleanBase}-custom`;
  if (!taken.has(firstCandidate)) {
    return firstCandidate;
  }
  let suffix = 2;
  while (taken.has(`${firstCandidate}-${suffix}`)) {
    suffix++;
  }
  return `${firstCandidate}-${suffix}`;
}

/**
 * Validates a preset identifier and returns a human-readable error message,
 * or null when valid.
 */
export function validatePresetName(
  name: string,
  options?: {
    existingPresetNames?: string[];
    originalPresetName?: string;
  }
): string | null {
  if (!name || typeof name !== 'string') {
    return 'Preset name cannot be empty';
  }
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return 'Preset name cannot be empty';
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return 'Only letters, numbers, hyphens, and underscores are allowed';
  }
  if (isBuiltinPreset(trimmed)) {
    return `"${trimmed}" is a built-in preset name and cannot be overwritten`;
  }
  const existing = options?.existingPresetNames;
  const original = options?.originalPresetName;
  if (Array.isArray(existing) && trimmed !== original && existing.includes(trimmed)) {
    return `Preset "${trimmed}" already exists`;
  }
  return null;
}

export function canSavePreset(options: {
  name: string;
  step?: PresetWizardStep | string;
  widgets?: any[];
  existingPresetNames?: string[];
  originalPresetName?: string;
}): boolean {
  if (options.step !== undefined && options.step !== 'hub') {
    return false;
  }
  const nameErr = validatePresetName(options.name, {
    existingPresetNames: options.existingPresetNames,
    originalPresetName: options.originalPresetName
  });
  if (nameErr !== null) return false;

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
  id: string;
  label: string;
  description: string;
  style: StyleConfig;
}

export const STYLE_CHOICES: StyleChoice[] = [
  {
    id: 'compact-bar',
    label: 'compact · bar',
    description: 'Short labels with block progress bar',
    style: { labels: 'compact', meter: 'bar' }
  },
  {
    id: 'compact-dots',
    label: 'compact · dots',
    description: 'Short labels with dot progress meter',
    style: { labels: 'compact', meter: 'dots' }
  },
  {
    id: 'compact-text',
    label: 'compact · text',
    description: 'Short labels with numeric percentage',
    style: { labels: 'compact', meter: 'text' }
  },
  {
    id: 'verbose-bar',
    label: 'verbose · bar',
    description: 'Full labels with block progress bar',
    style: { labels: 'verbose', meter: 'bar' }
  },
  {
    id: 'verbose-dots',
    label: 'verbose · dots',
    description: 'Full labels with dot progress meter',
    style: { labels: 'verbose', meter: 'dots' }
  },
  {
    id: 'verbose-text',
    label: 'verbose · text',
    description: 'Full labels with numeric percentage',
    style: { labels: 'verbose', meter: 'text' }
  },
  {
    id: 'none-bar',
    label: 'none · bar',
    description: 'Values only with block progress bar',
    style: { labels: 'none', meter: 'bar' }
  },
  {
    id: 'none-dots',
    label: 'none · dots',
    description: 'Values only with dot progress meter',
    style: { labels: 'none', meter: 'dots' }
  },
  {
    id: 'none-text',
    label: 'none · text',
    description: 'Values only with numeric percentage',
    style: { labels: 'none', meter: 'text' }
  }
];

const LOCALE_LABELS: Record<string, string> = {
  en: 'English (en / us)',
  'zh-tw': '繁體中文 (zh-tw)',
  ja: '日本語 (ja / jp)',
  tl: 'Tagalog / Filipino (tl / fil)',
  es: 'Español (es)'
};

const DEFAULT_WIDGET_IDS = [
  'model-name',
  'quota',
  'context-used',
  'git-branch',
  'memory-usage'
];

function initWidgetsFromPreset(initialPreset?: Partial<PresetDefinition>): WidgetConfig[] {
  if (initialPreset?.widgets && initialPreset.widgets.length > 0) {
    const normalized: WidgetConfig[] = initialPreset.widgets
      .map(w =>
        typeof w === 'string'
          ? { id: w, enabled: true }
          : { ...w, enabled: w.enabled !== false }
      )
      .filter(w => Boolean(w && w.id));
    return orderWidgetsEnabledFirst(normalized);
  }
  return orderWidgetsEnabledFirst(
    DEFAULT_WIDGET_IDS.map(id => ({ id, enabled: true }))
  );
}

export interface PresetWizardProps {
  initialPresetName?: string;
  initialPreset?: Partial<PresetDefinition>;
  isEditing?: boolean;
  mode?: PresetEditorMode;
  sourceBuiltinName?: string;
  originalPresetName?: string;
  existingPresetNames?: string[];
  windowSize?: number;
  columns?: number;
  onDraftChange?: (draft: PresetDefinition) => void;
  onSubViewChange?: (subView: PresetWizardStep) => void;
  onSave: (name: string, preset: PresetDefinition) => void;
  onCancel: () => void;
}

export const PresetWizard: React.FC<PresetWizardProps> = ({
  initialPresetName = '',
  initialPreset,
  isEditing = false,
  mode,
  sourceBuiltinName,
  originalPresetName,
  existingPresetNames = [],
  windowSize = 8,
  onDraftChange,
  onSubViewChange,
  onSave,
  onCancel
}) => {
  const effectiveMode: PresetEditorMode =
    mode ?? (isEditing ? (isBuiltinPreset(initialPresetName) ? 'customize' : 'edit') : 'new');

  const effectiveSourceBuiltin =
    sourceBuiltinName ??
    (effectiveMode === 'customize' && isBuiltinPreset(initialPresetName)
      ? initialPresetName
      : undefined);

  const effectiveOriginalName =
    originalPresetName ??
    (effectiveMode === 'edit' && initialPresetName && !isBuiltinPreset(initialPresetName)
      ? initialPresetName
      : undefined);

  const resolvedInitialName = (() => {
    if (effectiveMode === 'customize') {
      if (initialPresetName && !isBuiltinPreset(initialPresetName)) {
        return initialPresetName;
      }
      return generateCustomPresetName(
        effectiveSourceBuiltin || initialPresetName || 'preset',
        existingPresetNames
      );
    }
    return initialPresetName;
  })();

  const startsInNamePrompt = effectiveMode === 'new' && resolvedInitialName.trim().length === 0;

  const [view, setView] = useState<PresetWizardStep>(startsInNamePrompt ? 'name' : 'hub');
  const [isInitialNamePrompt, setIsInitialNamePrompt] = useState<boolean>(startsInNamePrompt);

  const [name, setName] = useState<string>(resolvedInitialName);
  const [draftName, setDraftName] = useState<string>(resolvedInitialName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [hubError, setHubError] = useState<string | null>(null);
  const [hubIndex, setHubIndex] = useState<number>(0);

  const locales = getAvailableLocales();
  const [language, setLanguage] = useState<SupportedLocale>(() => {
    return (initialPreset?.language as SupportedLocale) || 'en';
  });

  const [widgetItems, setWidgetItems] = useState<WidgetConfig[]>(() =>
    initWidgetsFromPreset(initialPreset)
  );
  const [draftWidgets, setDraftWidgets] = useState<WidgetConfig[]>(() =>
    initWidgetsFromPreset(initialPreset)
  );

  const [styleIndex, setStyleIndex] = useState<number>(() => {
    if (initialPreset?.style) {
      const targetLabels = initialPreset.style.labels || 'compact';
      const targetMeter = initialPreset.style.meter || 'bar';
      const idx = STYLE_CHOICES.findIndex(
        c => c.style.labels === targetLabels && c.style.meter === targetMeter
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

  const [subSelectedIndex, setSubSelectedIndex] = useState<number>(0);

  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  const onSubViewChangeRef = useRef(onSubViewChange);
  onSubViewChangeRef.current = onSubViewChange;

  const buildDraft = (overrides?: {
    name?: string;
    language?: SupportedLocale;
    widgets?: WidgetConfig[];
    styleIndex?: number;
    separatorIndex?: number;
    themeIndex?: number;
  }): PresetDefinition => {
    const targetName = overrides?.name ?? name;
    const targetLang = overrides?.language ?? language;
    const targetWidgets = overrides?.widgets ?? widgetItems;
    const targetStyleIdx = overrides?.styleIndex ?? styleIndex;
    const targetSepIdx = overrides?.separatorIndex ?? separatorIndex;
    const targetThemeIdx = overrides?.themeIndex ?? themeIndex;

    const enabledWidgets = targetWidgets
      .filter(w => w.enabled)
      .map(w => ({ ...w, enabled: true }));

    return {
      ...(targetName.trim() ? { name: targetName.trim() } : {}),
      ...(effectiveMode === 'edit' && initialPreset?.description
        ? { description: initialPreset.description }
        : {}),
      ...(initialPreset?.wrapping ? { wrapping: initialPreset.wrapping } : {}),
      language: targetLang,
      widgets: enabledWidgets,
      style: {
        ...(initialPreset?.style?.meterWidth !== undefined
          ? { meterWidth: initialPreset.style.meterWidth }
          : {}),
        ...(initialPreset?.style?.showPercentage !== undefined
          ? { showPercentage: initialPreset.style.showPercentage }
          : {}),
        ...(STYLE_CHOICES[targetStyleIdx]?.style || { labels: 'compact', meter: 'bar' })
      },
      separator: (separatorKeys[targetSepIdx] || 'pipe') as SeparatorType,
      theme: themeKeys[targetThemeIdx] || 'antigravity-neon'
    };
  };

  const emitDraft = (overrides?: Parameters<typeof buildDraft>[0]) => {
    onDraftChangeRef.current?.(buildDraft(overrides));
  };

  const transitionView = (nextView: PresetWizardStep) => {
    setView(nextView);
    onSubViewChangeRef.current?.(nextView);
  };

  // Emit initial draft and sub-view once on mount so LivePreview & Footer sync immediately
  useEffect(() => {
    onSubViewChangeRef.current?.(view);
    onDraftChangeRef.current?.(buildDraft());
  }, []);

  useInput((input, key) => {
    // 1. Name inline input sub-view
    if (view === 'name') {
      if (key.escape) {
        if (isInitialNamePrompt) {
          onCancel();
        } else {
          setDraftName(name);
          setNameError(null);
          transitionView('hub');
        }
        return;
      }

      if (key.return) {
        const err = validatePresetName(draftName, {
          existingPresetNames,
          originalPresetName: effectiveOriginalName
        });
        if (err) {
          setNameError(err);
          return;
        }
        const trimmed = draftName.trim();
        setName(trimmed);
        setDraftName(trimmed);
        setNameError(null);
        setHubError(null);
        setIsInitialNamePrompt(false);
        emitDraft({ name: trimmed });
        transitionView('hub');
        return;
      }

      if (key.backspace || key.delete) {
        const next = draftName.slice(0, -1);
        setDraftName(next);
        setNameError(
          next.trim().length > 0
            ? validatePresetName(next, {
                existingPresetNames,
                originalPresetName: effectiveOriginalName
              })
            : null
        );
        return;
      }

      if (
        input &&
        !key.ctrl &&
        !key.meta &&
        !key.tab &&
        !key.upArrow &&
        !key.downArrow &&
        !key.leftArrow &&
        !key.rightArrow
      ) {
        const next = draftName + input;
        setDraftName(next);
        setNameError(
          next.trim().length > 0
            ? validatePresetName(next, {
                existingPresetNames,
                originalPresetName: effectiveOriginalName
              })
            : null
        );
      }
      return;
    }

    // 2. Preset Editor Hub
    if (view === 'hub') {
      if (key.escape) {
        onCancel();
        return;
      }

      if (key.upArrow || input === 'k') {
        setHubIndex(prev => (prev > 0 ? prev - 1 : HUB_FIELDS.length - 1));
        return;
      }

      if (key.downArrow || input === 'j') {
        setHubIndex(prev => (prev < HUB_FIELDS.length - 1 ? prev + 1 : 0));
        return;
      }

      if (input === 's' || input === 'S') {
        const trimmedName = name.trim();
        const enabledList = widgetItems
          .filter(w => w.enabled)
          .map(w => ({ ...w, enabled: true }));
        const nameErr = validatePresetName(trimmedName, {
          existingPresetNames,
          originalPresetName: effectiveOriginalName
        });
        if (nameErr) {
          setHubError(nameErr);
          return;
        }
        if (
          !canSavePreset({
            name: trimmedName,
            step: 'hub',
            widgets: enabledList,
            existingPresetNames,
            originalPresetName: effectiveOriginalName
          })
        ) {
          setHubError('Enable at least 1 widget before saving');
          return;
        }
        setHubError(null);
        const finalPreset: PresetDefinition = {
          name: trimmedName,
          ...(effectiveMode === 'edit' && initialPreset?.description
            ? { description: initialPreset.description }
            : {}),
          ...(initialPreset?.wrapping ? { wrapping: initialPreset.wrapping } : {}),
          language,
          widgets: enabledList,
          style: {
            ...(initialPreset?.style?.meterWidth !== undefined
              ? { meterWidth: initialPreset.style.meterWidth }
              : {}),
            ...(initialPreset?.style?.showPercentage !== undefined
              ? { showPercentage: initialPreset.style.showPercentage }
              : {}),
            ...(STYLE_CHOICES[styleIndex]?.style || { labels: 'compact', meter: 'bar' })
          },
          separator: (separatorKeys[separatorIndex] || 'pipe') as SeparatorType,
          theme: themeKeys[themeIndex] || 'antigravity-neon'
        };
        onSave(trimmedName, finalPreset);
        return;
      }

      if (key.return) {
        setHubError(null);
        const selectedField = HUB_FIELDS[hubIndex]!;
        if (selectedField === 'name') {
          setDraftName(name);
          setNameError(null);
          transitionView('name');
        } else if (selectedField === 'widgets') {
          setDraftWidgets(widgetItems.map(w => ({ ...w })));
          setSubSelectedIndex(0);
          transitionView('widgets');
        } else if (selectedField === 'style') {
          setSubSelectedIndex(styleIndex);
          transitionView('style');
        } else if (selectedField === 'separator') {
          setSubSelectedIndex(separatorIndex);
          transitionView('separator');
        } else if (selectedField === 'theme') {
          setSubSelectedIndex(themeIndex);
          transitionView('theme');
        } else if (selectedField === 'language') {
          const langIdx = locales.indexOf(language);
          setSubSelectedIndex(langIdx >= 0 ? langIdx : 0);
          transitionView('language');
        }
      }
      return;
    }

    // 3. Widgets sub-view
    if (view === 'widgets') {
      if (key.escape) {
        const restored = widgetItems.map(w => ({ ...w }));
        setDraftWidgets(restored);
        emitDraft({ widgets: restored });
        transitionView('hub');
        return;
      }

      if (key.return) {
        const committed = draftWidgets.map(w => ({ ...w }));
        setWidgetItems(committed);
        setHubError(null);
        emitDraft({ widgets: committed });
        transitionView('hub');
        return;
      }

      const activeCount = draftWidgets.filter(w => w.enabled).length;

      if ((key.shift && (key.upArrow || input === 'K')) || input === 'K') {
        if (subSelectedIndex > 0 && subSelectedIndex < activeCount) {
          const next = [...draftWidgets];
          const temp = next[subSelectedIndex]!;
          next[subSelectedIndex] = next[subSelectedIndex - 1]!;
          next[subSelectedIndex - 1] = temp;
          setDraftWidgets(next);
          setSubSelectedIndex(subSelectedIndex - 1);
          emitDraft({ widgets: next });
        }
        return;
      }

      if ((key.shift && (key.downArrow || input === 'J')) || input === 'J') {
        if (subSelectedIndex >= 0 && subSelectedIndex < activeCount - 1) {
          const next = [...draftWidgets];
          const temp = next[subSelectedIndex]!;
          next[subSelectedIndex] = next[subSelectedIndex + 1]!;
          next[subSelectedIndex + 1] = temp;
          setDraftWidgets(next);
          setSubSelectedIndex(subSelectedIndex + 1);
          emitDraft({ widgets: next });
        }
        return;
      }

      if (key.upArrow || input === 'k') {
        setSubSelectedIndex(prev => (prev > 0 ? prev - 1 : draftWidgets.length - 1));
        return;
      }

      if (key.downArrow || input === 'j') {
        setSubSelectedIndex(prev => (prev < draftWidgets.length - 1 ? prev + 1 : 0));
        return;
      }

      if (input === ' ') {
        const target = draftWidgets[subSelectedIndex];
        if (!target) return;
        const wasEnabled = Boolean(target.enabled);
        const targetId = target.id;
        const toggled = draftWidgets.map((w, idx) =>
          idx === subSelectedIndex ? { ...w, enabled: !w.enabled } : w
        );
        const reordered = orderWidgetsEnabledFirst(toggled);
        setDraftWidgets(reordered);
        emitDraft({ widgets: reordered });

        const newActiveCount = reordered.filter(w => w.enabled).length;
        if (!wasEnabled) {
          const newIdx = reordered.findIndex(w => w.id === targetId);
          setSubSelectedIndex(newIdx >= 0 ? newIdx : Math.max(0, newActiveCount - 1));
        } else {
          setSubSelectedIndex(prev => Math.min(prev, reordered.length - 1));
        }
      }
      return;
    }

    // 4. Picker sub-views: style, separator, theme, language
    if (view === 'style') {
      if (key.escape) {
        emitDraft({ styleIndex });
        transitionView('hub');
        return;
      }
      if (key.upArrow || input === 'k') {
        const next = subSelectedIndex > 0 ? subSelectedIndex - 1 : STYLE_CHOICES.length - 1;
        setSubSelectedIndex(next);
        emitDraft({ styleIndex: next });
        return;
      }
      if (key.downArrow || input === 'j') {
        const next = subSelectedIndex < STYLE_CHOICES.length - 1 ? subSelectedIndex + 1 : 0;
        setSubSelectedIndex(next);
        emitDraft({ styleIndex: next });
        return;
      }
      if (key.return) {
        setStyleIndex(subSelectedIndex);
        emitDraft({ styleIndex: subSelectedIndex });
        transitionView('hub');
      }
      return;
    }

    if (view === 'separator') {
      if (key.escape) {
        emitDraft({ separatorIndex });
        transitionView('hub');
        return;
      }
      if (key.upArrow || input === 'k') {
        const next = subSelectedIndex > 0 ? subSelectedIndex - 1 : separatorKeys.length - 1;
        setSubSelectedIndex(next);
        emitDraft({ separatorIndex: next });
        return;
      }
      if (key.downArrow || input === 'j') {
        const next = subSelectedIndex < separatorKeys.length - 1 ? subSelectedIndex + 1 : 0;
        setSubSelectedIndex(next);
        emitDraft({ separatorIndex: next });
        return;
      }
      if (key.return) {
        setSeparatorIndex(subSelectedIndex);
        emitDraft({ separatorIndex: subSelectedIndex });
        transitionView('hub');
      }
      return;
    }

    if (view === 'theme') {
      if (key.escape) {
        emitDraft({ themeIndex });
        transitionView('hub');
        return;
      }
      if (key.upArrow || input === 'k') {
        const next = subSelectedIndex > 0 ? subSelectedIndex - 1 : themeKeys.length - 1;
        setSubSelectedIndex(next);
        emitDraft({ themeIndex: next });
        return;
      }
      if (key.downArrow || input === 'j') {
        const next = subSelectedIndex < themeKeys.length - 1 ? subSelectedIndex + 1 : 0;
        setSubSelectedIndex(next);
        emitDraft({ themeIndex: next });
        return;
      }
      if (key.return) {
        setThemeIndex(subSelectedIndex);
        emitDraft({ themeIndex: subSelectedIndex });
        transitionView('hub');
      }
      return;
    }

    if (view === 'language') {
      if (key.escape) {
        emitDraft({ language });
        transitionView('hub');
        return;
      }
      if (key.upArrow || input === 'k') {
        const next = subSelectedIndex > 0 ? subSelectedIndex - 1 : locales.length - 1;
        setSubSelectedIndex(next);
        emitDraft({ language: (locales[next] as SupportedLocale) || 'en' });
        return;
      }
      if (key.downArrow || input === 'j') {
        const next = subSelectedIndex < locales.length - 1 ? subSelectedIndex + 1 : 0;
        setSubSelectedIndex(next);
        emitDraft({ language: (locales[next] as SupportedLocale) || 'en' });
        return;
      }
      if (key.return) {
        const committed = (locales[subSelectedIndex] as SupportedLocale) || 'en';
        setLanguage(committed);
        emitDraft({ language: committed });
        transitionView('hub');
      }
    }
  });

  // Render inline sub-views
  if (view === 'name') {
    const heading = isInitialNamePrompt ? 'New Preset' : 'Rename Preset';
    return (
      <Box flexDirection="column" paddingX={1} width="100%">
        <Box marginBottom={1} flexDirection="column">
          <Text bold color="white">
            {heading}
          </Text>
          <Text color="#737373">
            ↳ Enter a unique identifier (letters, numbers, hyphens, underscores)
          </Text>
        </Box>

        <Box>
          <Text bold color="white">
            {'❯ Name: '}
          </Text>
          <Text bold color="white">
            {draftName}
          </Text>
          <Text color="#e5c07b">_</Text>
        </Box>

        {nameError ? (
          <Box marginTop={1} paddingLeft={2}>
            <Text color="#e06c75">{nameError}</Text>
          </Box>
        ) : null}
      </Box>
    );
  }

  if (view === 'widgets') {
    return (
      <WidgetList
        title="Preset Widgets"
        widgets={draftWidgets}
        selectedIndex={subSelectedIndex}
        windowSize={windowSize}
        width="100%"
      />
    );
  }

  if (view === 'style') {
    const items: SelectionItem[] = STYLE_CHOICES.map((choice, idx) => ({
      id: choice.id,
      title: choice.label.padEnd(18),
      subtitle: choice.description,
      active: idx === styleIndex
    }));
    return (
      <SelectionList
        title="Widget Style"
        items={items}
        selectedIndex={subSelectedIndex}
        windowSize={windowSize}
        width="100%"
      />
    );
  }

  if (view === 'separator') {
    const items: SelectionItem[] = separatorKeys.map((sep, idx) => ({
      id: sep,
      title: sep.padEnd(12),
      active: idx === separatorIndex
    }));
    return (
      <SelectionList
        title="Badge Separators"
        items={items}
        selectedIndex={subSelectedIndex}
        windowSize={windowSize}
        width="100%"
      />
    );
  }

  if (view === 'theme') {
    const items: SelectionItem[] = themeKeys.map((th, idx) => {
      const t = (BUILTIN_THEMES as Record<string, any>)[th];
      return {
        id: th,
        title: `${th.padEnd(20)} (${t?.displayName || th})`,
        subtitle: t?.description || undefined,
        active: idx === themeIndex
      };
    });
    return (
      <SelectionList
        title="Color Themes"
        items={items}
        selectedIndex={subSelectedIndex}
        windowSize={windowSize}
        width="100%"
      />
    );
  }

  if (view === 'language') {
    const items: SelectionItem[] = locales.map(loc => {
      const label = LOCALE_LABELS[loc] || loc;
      return {
        id: loc,
        title: `${loc.padEnd(8)} (${label})`,
        active: language === loc
      };
    });
    return (
      <SelectionList
        title="Language"
        items={items}
        selectedIndex={subSelectedIndex}
        windowSize={windowSize}
        width="100%"
      />
    );
  }

  // Default: Preset Editor Hub
  const enabledCount = widgetItems.filter(w => w.enabled).length;
  const totalCount = widgetItems.length;
  const currentStyleLabel = STYLE_CHOICES[styleIndex]?.label || 'compact · bar';
  const currentSeparator = separatorKeys[separatorIndex] || 'pipe';
  const currentTheme = themeKeys[themeIndex] || 'antigravity-neon';

  const headerPrefix =
    effectiveMode === 'customize'
      ? 'Customize Preset'
      : effectiveMode === 'edit'
      ? 'Edit Preset'
      : 'New Preset';

  const hubRows: Array<{ id: HubField; label: string; value: string; subtitle: string }> = [
    {
      id: 'name',
      label: 'Name',
      value: name,
      subtitle: 'Press Enter to rename'
    },
    {
      id: 'widgets',
      label: 'Widgets',
      value: `${enabledCount}/${totalCount} active`,
      subtitle: 'Toggle and reorder statusline widgets'
    },
    {
      id: 'style',
      label: 'Style',
      value: currentStyleLabel,
      subtitle: 'Label verbosity and progress meter style'
    },
    {
      id: 'separator',
      label: 'Separator',
      value: currentSeparator,
      subtitle: 'Divider glyph between widgets'
    },
    {
      id: 'theme',
      label: 'Theme',
      value: currentTheme,
      subtitle: 'Statusline color palette'
    },
    {
      id: 'language',
      label: 'Language',
      value: language,
      subtitle: 'Localized widget labels'
    }
  ];

  return (
    <Box flexDirection="column" paddingX={1} width="100%">
      <Box flexDirection="column" marginBottom={1}>
        <Text bold color="white">
          {`${headerPrefix}: ${name}`}
          <Text color="#e5c07b">{' (draft)'}</Text>
        </Text>
        {effectiveSourceBuiltin ? (
          <Text color="#737373">{`↳ Cloned from built-in "${effectiveSourceBuiltin}"`}</Text>
        ) : null}
      </Box>

      {hubRows.map((row, idx) => {
        const isSelected = idx === hubIndex;
        if (isSelected) {
          return (
            <Box key={row.id} flexDirection="column">
              <Text bold color="white">
                {`❯ ${row.label.padEnd(11)} ${row.value}`}
              </Text>
              <Box paddingLeft={2}>
                <Text color="#737373">{`↳ ${row.subtitle}`}</Text>
              </Box>
            </Box>
          );
        }

        return (
          <Box key={row.id}>
            <Text color="#d4d4d4">
              {`  ${row.label.padEnd(11)} ${row.value}`}
            </Text>
          </Box>
        );
      })}

      {hubError ? (
        <Box marginTop={1}>
          <Text color="#e06c75">{hubError}</Text>
        </Box>
      ) : null}
    </Box>
  );
};
