import React, { useState, useEffect, useRef } from 'react';
import { Box, useInput, useApp, useStdout } from 'ink';
import { loadConfig, saveConfig, applyPreset, type SlineConfig } from '@sline/core';
import { Header, getHeaderLayout } from './components/Header.js';
import { LivePreview } from './components/LivePreview.js';
import { WidgetList, orderWidgetsEnabledFirst } from './components/WidgetList.js';
import {
  Footer,
  WIDGET_FOOTER_ACTIONS,
  SETTINGS_FOOTER_ACTIONS,
  PRESET_FOOTER_ACTIONS,
  WIZARD_HUB_FOOTER_ACTIONS,
  WIZARD_NAME_FOOTER_ACTIONS,
  WIZARD_WIDGETS_FOOTER_ACTIONS,
  WIZARD_PICKER_FOOTER_ACTIONS
} from './components/Footer.js';
import { PresetModal, getPresetNames } from './components/PresetModal.js';
import {
  PresetWizard,
  isBuiltinPreset,
  deletePreset,
  generateCustomPresetName,
  type PresetWizardStep,
  type PresetEditorMode
} from './components/PresetWizard.js';
import { SeparatorModal } from './components/SeparatorModal.js';
import { ThemeModal } from './components/ThemeModal.js';
import { LanguageModal } from './components/LanguageModal.js';
import { syncAntigravitySettings, registerTrustedHook, deployHookFiles } from '../adapters/index.js';
import { SEPARATORS, BUILTIN_THEMES, BUILTIN_PRESETS, getAvailableLocales, type SeparatorStyle, type SupportedLocale, type PresetDefinition } from '@sline/core';

export type TuiViewMode = 'widgets' | 'themes' | 'presets' | 'separators' | 'languages' | 'preset-wizard';

interface AppProps {
  initialConfig?: SlineConfig;
  onExit?: () => void;
  onConfigChange?: (config: SlineConfig) => void;
}

export const App: React.FC<AppProps> = ({ initialConfig, onExit, onConfigChange }) => {
  const { exit } = useApp();
  const { stdout, write } = useStdout();
  const [dimensions, setDimensions] = useState(() => ({
    columns: stdout?.columns || 80,
    rows: stdout?.rows || 24,
  }));
  const [, setRedrawTick] = useState(0);

  useEffect(() => {
    if (!stdout) return;
    const handleResize = () => {
      // Clear screen and immediately restore output via Ink's writeToStdout
      if (typeof write === 'function') {
        write('\x1b[2J\x1b[3J\x1b[H');
      }
      setDimensions({
        columns: stdout.columns || 80,
        rows: stdout.rows || 24,
      });
      setRedrawTick(t => t + 1);
    };

    if (typeof stdout.on === 'function') {
      stdout.on('resize', handleResize);
    }
    return () => {
      if (typeof stdout.off === 'function') {
        stdout.off('resize', handleResize);
      }
    };
  }, [stdout, write]);

  const columns = dimensions.columns;
  const rows = dimensions.rows;
  const [config, setConfig] = useState<SlineConfig>(() => {
    const loaded = initialConfig || loadConfig();
    return {
      ...loaded,
      widgets: orderWidgetsEnabledFirst(loaded.widgets || []),
    };
  });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [viewMode, setViewMode] = useState<TuiViewMode>('widgets');
  const [settingIndex, setSettingIndex] = useState(0);
  const backupConfigRef = useRef<SlineConfig | null>(null);
  const preWizardConfigRef = useRef<SlineConfig | null>(null);

  const [wizardPresetName, setWizardPresetName] = useState('');
  const [wizardPreset, setWizardPreset] = useState<Partial<PresetDefinition> | undefined>(undefined);
  const [wizardIsEditing, setWizardIsEditing] = useState(false);
  const [wizardMode, setWizardMode] = useState<PresetEditorMode>('new');
  const [wizardSourceBuiltin, setWizardSourceBuiltin] = useState<string | undefined>(undefined);
  const [wizardOriginalName, setWizardOriginalName] = useState<string | undefined>(undefined);
  const [wizardSubView, setWizardSubView] = useState<PresetWizardStep>('hub');

  const [statusMessage, setStatusMessage] = useState<string | undefined>(undefined);

  useEffect(() => {
    onConfigChange?.(config);
  }, [config, onConfigChange]);

  const widgets = config.widgets || [];
  const selectedWidget = widgets[selectedIndex];
  const presetNames = getPresetNames(config);
  const separatorStyles = Object.keys(SEPARATORS) as SeparatorStyle[];
  const themeKeys = Object.keys(BUILTIN_THEMES);
  const availableLocales = getAvailableLocales();

  const applyPresetSafely = (source: SlineConfig, presetName: string): SlineConfig => {
    if (source.presets?.[presetName]) {
      return applyPreset(source, presetName);
    }
    const builtin = (BUILTIN_PRESETS as Record<string, PresetDefinition>)[presetName];
    if (builtin) {
      const withBuiltin: SlineConfig = {
        ...source,
        presets: { ...source.presets, [presetName]: builtin }
      };
      const applied = applyPreset(withBuiltin, presetName);
      return { ...applied, presets: source.presets };
    }
    return applyPreset(source, presetName);
  };

  useInput((input, key) => {
    // Exit on Ctrl+C unconditionally
    if (key.ctrl && input === 'c') {
      if (onExit) onExit();
      exit();
      return;
    }

    // Redraw screen on Ctrl+L across all view modes
    if (key.ctrl && (input === 'l' || input === 'L')) {
      if (typeof write === 'function') {
        write('\x1b[2J\x1b[3J\x1b[H');
      }
      setRedrawTick(t => t + 1);
      setStatusMessage('✓ Screen redrawn');
      return;
    }

    if (viewMode === 'preset-wizard') {
      return;
    }

    // Modal / Setting Interaction Mode
    if (viewMode !== 'widgets') {
      if (viewMode === 'presets') {
        if (input === 'n' || input === 'N') {
          const base = backupConfigRef.current || config;
          preWizardConfigRef.current = JSON.parse(JSON.stringify(config));
          setWizardMode('new');
          setWizardSourceBuiltin(undefined);
          setWizardOriginalName(undefined);
          setWizardPresetName('');
          setWizardPreset({
            language: base.language,
            widgets: JSON.parse(JSON.stringify(base.widgets || [])),
            style: base.style ? { ...base.style } : { labels: 'compact', meter: 'bar' },
            separator: base.separator,
            theme: base.theme
          });
          setWizardIsEditing(false);
          setWizardSubView('name');
          setViewMode('preset-wizard');
          return;
        }

        if (input === 'e' || input === 'E') {
          const base = backupConfigRef.current || config;
          const selectedPresetName = presetNames[settingIndex] || 'default';
          const existing =
            base.presets?.[selectedPresetName] ||
            (BUILTIN_PRESETS as Record<string, PresetDefinition>)?.[selectedPresetName];
          preWizardConfigRef.current = JSON.parse(JSON.stringify(config));

          if (isBuiltinPreset(selectedPresetName)) {
            const customName = generateCustomPresetName(
              selectedPresetName,
              getPresetNames(base)
            );
            setWizardMode('customize');
            setWizardSourceBuiltin(selectedPresetName);
            setWizardOriginalName(undefined);
            setWizardPresetName(customName);
          } else {
            setWizardMode('edit');
            setWizardSourceBuiltin(undefined);
            setWizardOriginalName(selectedPresetName);
            setWizardPresetName(selectedPresetName);
          }

          setWizardPreset(existing ? JSON.parse(JSON.stringify(existing)) : undefined);
          setWizardIsEditing(true);
          setWizardSubView('hub');
          setViewMode('preset-wizard');
          return;
        }

        if (input === 'd' || input === 'D' || key.delete) {
          const selectedPresetName = presetNames[settingIndex] || 'default';
          if (isBuiltinPreset(selectedPresetName)) {
            setStatusMessage(`⚠️ Cannot delete built-in preset "${selectedPresetName}"`);
            return;
          }
          // Use backup config (saved state before live preview) for deletion
          // so we correctly detect if the deleted preset was the *saved* active preset
          const sourceConfig = backupConfigRef.current || config;
          const res = deletePreset(sourceConfig, selectedPresetName);
          if (res.success) {
            setConfig(res.config);
            try {
              saveConfig(res.config);
            } catch (err: any) {
              setStatusMessage(`⚠️ Failed to save configuration: ${err.message}`);
              return;
            }
            backupConfigRef.current = res.config;
            const newPresetNames = getPresetNames(res.config);
            setSettingIndex(prev => Math.min(prev, Math.max(0, newPresetNames.length - 1)));
            setStatusMessage(`✓ Deleted preset "${selectedPresetName}"`);
          } else {
            setStatusMessage(`⚠️ ${res.error || 'Failed to delete preset'}`);
          }
          return;
        }
      }

      if (key.escape) {
        if (backupConfigRef.current) {
          const restored = backupConfigRef.current;
          setConfig(restored);
          if (restored.widgets && restored.widgets.length > 0) {
            setSelectedIndex(prev => Math.min(prev, restored.widgets.length - 1));
          }
        }
        backupConfigRef.current = null;
        setViewMode('widgets');
        return;
      }

      if (key.return) {
        if (viewMode === 'themes') {
          const chosen = themeKeys[settingIndex] || 'antigravity-neon';
          setConfig(prev => ({ ...prev, theme: chosen }));
          setStatusMessage(`✓ Changed theme to "${chosen}"`);
        } else if (viewMode === 'presets') {
          const chosen = presetNames[settingIndex] || 'default';
          try {
            const updated = applyPresetSafely(backupConfigRef.current || config, chosen);
            const orderedWidgets = orderWidgetsEnabledFirst(updated.widgets || []);
            setConfig({ ...updated, widgets: orderedWidgets });
            if (orderedWidgets.length > 0) {
              setSelectedIndex(prev => Math.min(prev, orderedWidgets.length - 1));
            } else {
              setSelectedIndex(0);
            }
            setStatusMessage(`✓ Applied preset "${chosen}"`);
          } catch {
            setStatusMessage(`⚠️ Failed to apply preset "${chosen}"`);
          }
        } else if (viewMode === 'separators') {
          const chosen = separatorStyles[settingIndex] || 'pipe';
          setConfig(prev => ({ ...prev, separator: chosen }));
          setStatusMessage(`✓ Changed separator to "${chosen}"`);
        } else if (viewMode === 'languages') {
          const chosen = availableLocales[settingIndex] || 'en';
          setConfig(prev => ({ ...prev, language: chosen as SupportedLocale }));
          setStatusMessage(`✓ Changed language to "${chosen}"`);
        }
        backupConfigRef.current = null;
        setViewMode('widgets');
        return;
      }

      // Navigation up
      if (input === 'k' || key.upArrow) {
        if (viewMode === 'themes') {
          const next = settingIndex > 0 ? settingIndex - 1 : themeKeys.length - 1;
          setSettingIndex(next);
          const chosen = themeKeys[next] || 'antigravity-neon';
          setConfig(prev => ({ ...prev, theme: chosen }));
        } else if (viewMode === 'presets') {
          const next = settingIndex > 0 ? settingIndex - 1 : presetNames.length - 1;
          setSettingIndex(next);
          const chosen = presetNames[next] || 'default';
          try {
            const updated = applyPresetSafely(backupConfigRef.current || config, chosen);
            const orderedWidgets = orderWidgetsEnabledFirst(updated.widgets || []);
            setConfig({ ...updated, widgets: orderedWidgets });
            if (orderedWidgets.length > 0) {
              setSelectedIndex(prev => Math.min(prev, orderedWidgets.length - 1));
            } else {
              setSelectedIndex(0);
            }
          } catch {}
        } else if (viewMode === 'separators') {
          const next = settingIndex > 0 ? settingIndex - 1 : separatorStyles.length - 1;
          setSettingIndex(next);
          const chosen = separatorStyles[next] || 'pipe';
          setConfig(prev => ({ ...prev, separator: chosen }));
        } else if (viewMode === 'languages') {
          const next = settingIndex > 0 ? settingIndex - 1 : availableLocales.length - 1;
          setSettingIndex(next);
          const chosen = availableLocales[next] || 'en';
          setConfig(prev => ({ ...prev, language: chosen as SupportedLocale }));
        }
        return;
      }

      // Navigation down
      if (input === 'j' || key.downArrow) {
        if (viewMode === 'themes') {
          const next = settingIndex < themeKeys.length - 1 ? settingIndex + 1 : 0;
          setSettingIndex(next);
          const chosen = themeKeys[next] || 'antigravity-neon';
          setConfig(prev => ({ ...prev, theme: chosen }));
        } else if (viewMode === 'presets') {
          const next = settingIndex < presetNames.length - 1 ? settingIndex + 1 : 0;
          setSettingIndex(next);
          const chosen = presetNames[next] || 'default';
          try {
            const updated = applyPresetSafely(backupConfigRef.current || config, chosen);
            const orderedWidgets = orderWidgetsEnabledFirst(updated.widgets || []);
            setConfig({ ...updated, widgets: orderedWidgets });
            if (orderedWidgets.length > 0) {
              setSelectedIndex(prev => Math.min(prev, orderedWidgets.length - 1));
            } else {
              setSelectedIndex(0);
            }
          } catch {}
        } else if (viewMode === 'separators') {
          const next = settingIndex < separatorStyles.length - 1 ? settingIndex + 1 : 0;
          setSettingIndex(next);
          const chosen = separatorStyles[next] || 'pipe';
          setConfig(prev => ({ ...prev, separator: chosen }));
        } else if (viewMode === 'languages') {
          const next = settingIndex < availableLocales.length - 1 ? settingIndex + 1 : 0;
          setSettingIndex(next);
          const chosen = availableLocales[next] || 'en';
          setConfig(prev => ({ ...prev, language: chosen as SupportedLocale }));
        }
        return;
      }

      // Any other input: ignore! (user must press Esc first)
      return;
    }

    // Standard Main Dashboard Keybindings (viewMode === 'widgets')
    if (input === 'q' || input === 'Q' || key.escape) {
      if (onExit) onExit();
      exit();
      return;
    }

    if (input === 't' || input === 'T') {
      backupConfigRef.current = JSON.parse(JSON.stringify(config));
      const activeIdx = themeKeys.indexOf(config.theme || 'antigravity-neon');
      setSettingIndex(activeIdx >= 0 ? activeIdx : 0);
      setViewMode('themes');
      return;
    }

    if (input === 'p' || input === 'P') {
      backupConfigRef.current = JSON.parse(JSON.stringify(config));
      const activeIdx = presetNames.indexOf(config.activePreset || 'default');
      setSettingIndex(activeIdx >= 0 ? activeIdx : 0);
      setViewMode('presets');
      return;
    }

    if (input === 'x' || input === 'X') {
      backupConfigRef.current = JSON.parse(JSON.stringify(config));
      const activeIdx = separatorStyles.indexOf(config.separator || 'pipe');
      setSettingIndex(activeIdx >= 0 ? activeIdx : 0);
      setViewMode('separators');
      return;
    }

    if (input === 'l' || input === 'L') {
      backupConfigRef.current = JSON.parse(JSON.stringify(config));
      const activeIdx = availableLocales.indexOf(config.language || 'en');
      setSettingIndex(activeIdx >= 0 ? activeIdx : 0);
      setViewMode('languages');
      return;
    }

    if (input === 's' || input === 'S') {
      try {
        saveConfig(config);
        deployHookFiles();
        syncAntigravitySettings({ config });
        registerTrustedHook();
        setStatusMessage('✓ Configuration saved and synchronized to 3-tier settings!');
      } catch (err: any) {
        setStatusMessage(`⚠️ Error saving: ${err.message}`);
      }
      return;
    }

    const activeCount = widgets.filter(w => w.enabled).length;

    if ((key.shift && (key.upArrow || input === 'K')) || input === 'K') {
      // Reorder widget UP within active set
      if (selectedIndex > 0 && selectedIndex < activeCount) {
        const nextWidgets = [...widgets];
        const temp = nextWidgets[selectedIndex]!;
        nextWidgets[selectedIndex] = nextWidgets[selectedIndex - 1]!;
        nextWidgets[selectedIndex - 1] = temp;
        setConfig({ ...config, widgets: nextWidgets });
        setSelectedIndex(selectedIndex - 1);
        setStatusMessage(`Moved "${temp.id}" up`);
      }
      return;
    }

    if ((key.shift && (key.downArrow || input === 'J')) || input === 'J') {
      // Reorder widget DOWN within active set
      if (selectedIndex >= 0 && selectedIndex < activeCount - 1) {
        const nextWidgets = [...widgets];
        const temp = nextWidgets[selectedIndex]!;
        nextWidgets[selectedIndex] = nextWidgets[selectedIndex + 1]!;
        nextWidgets[selectedIndex + 1] = temp;
        setConfig({ ...config, widgets: nextWidgets });
        setSelectedIndex(selectedIndex + 1);
        setStatusMessage(`Moved "${temp.id}" down`);
      }
      return;
    }

    if (input === 'k' || key.upArrow) {
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : widgets.length - 1));
      return;
    }

    if (input === 'j' || key.downArrow) {
      setSelectedIndex(prev => (prev < widgets.length - 1 ? prev + 1 : 0));
      return;
    }

    if (input === ' ') {
      // Toggle widget enabled
      if (selectedWidget) {
        const wasEnabled = Boolean(selectedWidget.enabled);
        const targetId = selectedWidget.id;

        const nextWidgets = widgets.map((w, idx) =>
          idx === selectedIndex ? { ...w, enabled: !w.enabled } : w
        );
        const reordered = orderWidgetsEnabledFirst(nextWidgets);
        setConfig({ ...config, widgets: reordered });

        const newActiveCount = reordered.filter(w => w.enabled).length;

        if (!wasEnabled) {
          // Inactive widget enabled -> moves to bottom of active section, adjust selectedIndex to follow newly enabled widget
          const newIdx = reordered.findIndex(w => w.id === targetId);
          setSelectedIndex(newIdx >= 0 ? newIdx : Math.max(0, newActiveCount - 1));
        } else {
          // Active widget disabled -> moves into inactive section, adjust selectedIndex
          setSelectedIndex(prev => Math.min(prev, reordered.length - 1));
        }
        setStatusMessage(`Toggled "${targetId}" ${!wasEnabled ? 'ON' : 'OFF'}`);
      }
      return;
    }
  });

  const layout = getHeaderLayout(columns);
  const headerHeight = layout === 'row' ? 8 : layout === 'column' ? 11 : 3;
  const overhead = headerHeight + 10;
  const dynamicWindowSize = Math.min(8, Math.max(3, rows - overhead));

  const savedActiveTheme = backupConfigRef.current?.theme || config.theme;
  const savedActivePreset = backupConfigRef.current?.activePreset || config.activePreset;
  const savedActiveSep = backupConfigRef.current?.separator || config.separator;
  const savedActiveLang = backupConfigRef.current?.language || config.language;

  return (
    <Box flexDirection="column" padding={1} width="100%">
      <Header
        activePreset={config.activePreset || 'default'}
        theme={config.theme || 'default'}
        language={config.language || 'en'}
        columns={columns}
      />
      <Box marginTop={1}>
        <LivePreview config={config} columns={columns} />
      </Box>

      <Box marginTop={1}>
        {viewMode === 'preset-wizard' ? (
          <PresetWizard
            initialPresetName={wizardPresetName}
            initialPreset={wizardPreset}
            isEditing={wizardIsEditing}
            mode={wizardMode}
            sourceBuiltinName={wizardSourceBuiltin}
            originalPresetName={wizardOriginalName}
            existingPresetNames={getPresetNames(backupConfigRef.current || config)}
            windowSize={dynamicWindowSize}
            columns={columns}
            onSubViewChange={(subView) => {
              setWizardSubView(subView);
            }}
            onDraftChange={(draft) => {
              const base = backupConfigRef.current || config;
              const draftWidgets = Array.isArray(draft.widgets)
                ? draft.widgets.map(w =>
                    typeof w === 'string'
                      ? { id: w, enabled: true }
                      : { ...w, enabled: w.enabled !== false }
                  )
                : base.widgets;
              setConfig(prev => ({
                ...prev,
                activePreset: draft.name || base.activePreset,
                theme: draft.theme || prev.theme,
                separator: draft.separator || prev.separator,
                style: draft.style ? { ...draft.style } : prev.style,
                language: draft.language || prev.language,
                widgets: orderWidgetsEnabledFirst(draftWidgets)
              }));
            }}
            onSave={(name, presetDef) => {
              try {
                const base = backupConfigRef.current || config;
                const nextPresets: Record<string, PresetDefinition> = {
                  ...base.presets
                };
                if (
                  wizardMode === 'edit' &&
                  wizardOriginalName &&
                  wizardOriginalName !== name
                ) {
                  delete nextPresets[wizardOriginalName];
                }
                nextPresets[name] = presetDef;
                let nextConfig: SlineConfig = {
                  ...base,
                  presets: nextPresets
                };
                nextConfig = applyPreset(nextConfig, name);
                const orderedWidgets = orderWidgetsEnabledFirst(nextConfig.widgets || []);
                nextConfig = { ...nextConfig, widgets: orderedWidgets };
                setConfig(nextConfig);
                setSelectedIndex(prev =>
                  orderedWidgets.length > 0 ? Math.min(prev, orderedWidgets.length - 1) : 0
                );
                saveConfig(nextConfig);
                deployHookFiles();
                syncAntigravitySettings({ config: nextConfig });
                registerTrustedHook();
                backupConfigRef.current = null;
                preWizardConfigRef.current = null;
                setViewMode('widgets');
                setStatusMessage(`✓ Preset "${name}" saved and applied!`);
              } catch (err: any) {
                setStatusMessage(`⚠️ Error saving preset: ${err.message}`);
                setViewMode('widgets');
              }
            }}
            onCancel={() => {
              const restoreTarget = preWizardConfigRef.current || backupConfigRef.current;
              if (restoreTarget) {
                setConfig(restoreTarget);
              }
              preWizardConfigRef.current = null;
              setViewMode('presets');
            }}
          />
        ) : viewMode === 'themes' ? (
          <ThemeModal
            config={{ ...config, theme: savedActiveTheme }}
            selectedIndex={settingIndex}
            windowSize={dynamicWindowSize}
            width="100%"
          />
        ) : viewMode === 'presets' ? (
          <PresetModal
            config={{ ...config, activePreset: savedActivePreset }}
            selectedIndex={settingIndex}
            windowSize={dynamicWindowSize}
            width="100%"
          />
        ) : viewMode === 'separators' ? (
          <SeparatorModal
            config={{ ...config, separator: savedActiveSep }}
            selectedIndex={settingIndex}
            windowSize={dynamicWindowSize}
            width="100%"
          />
        ) : viewMode === 'languages' ? (
          <LanguageModal
            config={{ ...config, language: savedActiveLang }}
            selectedIndex={settingIndex}
            windowSize={dynamicWindowSize}
            width="100%"
          />
        ) : (
          <WidgetList
            widgets={widgets}
            selectedIndex={selectedIndex}
            width="100%"
            windowSize={dynamicWindowSize}
          />
        )}
      </Box>

      <Footer
        statusMessage={statusMessage}
        actions={
          viewMode === 'widgets'
            ? WIDGET_FOOTER_ACTIONS
            : viewMode === 'presets'
            ? PRESET_FOOTER_ACTIONS
            : viewMode === 'preset-wizard'
            ? wizardSubView === 'hub'
              ? WIZARD_HUB_FOOTER_ACTIONS
              : wizardSubView === 'name'
              ? WIZARD_NAME_FOOTER_ACTIONS
              : wizardSubView === 'widgets'
              ? WIZARD_WIDGETS_FOOTER_ACTIONS
              : WIZARD_PICKER_FOOTER_ACTIONS
            : SETTINGS_FOOTER_ACTIONS
        }
      />
    </Box>
  );
};

