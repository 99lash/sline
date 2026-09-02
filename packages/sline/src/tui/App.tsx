import React, { useState } from 'react';
import { Box, useInput, useApp } from 'ink';
import { loadConfig, saveConfig, applyPreset, type SlineConfig } from '@sline/core';
import { Header } from './components/Header.js';
import { LivePreview } from './components/LivePreview.js';
import { WidgetList } from './components/WidgetList.js';
import { Inspector } from './components/Inspector.js';
import { Footer } from './components/Footer.js';
import { PresetModal } from './components/PresetModal.js';
import { SeparatorModal } from './components/SeparatorModal.js';
import { ThemeModal } from './components/ThemeModal.js';
import { LanguageModal } from './components/LanguageModal.js';
import { syncAntigravitySettings, registerTrustedHook, deployHookFiles } from '../adapters/index.js';
import { SEPARATORS, BUILTIN_THEMES, getAvailableLocales, type SeparatorStyle, type SupportedLocale } from '@sline/core';

interface AppProps {
  initialConfig?: SlineConfig;
  onExit?: () => void;
}

export const App: React.FC<AppProps> = ({ initialConfig, onExit }) => {
  const { exit } = useApp();
  const [config, setConfig] = useState<SlineConfig>(() => initialConfig || loadConfig());
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activePane, setActivePane] = useState<'left' | 'right'>('left');
  
  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [presetIndex, setPresetIndex] = useState(0);

  const [separatorModalOpen, setSeparatorModalOpen] = useState(false);
  const [separatorIndex, setSeparatorIndex] = useState(0);

  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [themeIndex, setThemeIndex] = useState(0);

  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const [languageIndex, setLanguageIndex] = useState(0);

  const [statusMessage, setStatusMessage] = useState<string | undefined>(undefined);

  const widgets = config.widgets || [];
  const selectedWidget = widgets[selectedIndex];
  const presetNames = Array.from(new Set(['default', ...Object.keys(config.presets || {})]));
  const separatorStyles = Object.keys(SEPARATORS) as SeparatorStyle[];
  const themeKeys = Object.keys(BUILTIN_THEMES);
  const availableLocales = getAvailableLocales();

  useInput((input, key) => {
    // 1. Preset Modal Interaction
    if (presetModalOpen) {
      if (key.escape) {
        setPresetModalOpen(false);
        return;
      }
      if (key.upArrow) {
        setPresetIndex(prev => (prev > 0 ? prev - 1 : presetNames.length - 1));
        return;
      }
      if (key.downArrow) {
        setPresetIndex(prev => (prev < presetNames.length - 1 ? prev + 1 : 0));
        return;
      }
      if (key.return) {
        const name = presetNames[presetIndex] || 'default';
        try {
          const updated = applyPreset(config, name);
          setConfig(updated);
          setStatusMessage(`✓ Applied preset "${name}"`);
        } catch {
          setStatusMessage(`⚠️ Failed to apply preset "${name}"`);
        }
        setPresetModalOpen(false);
        return;
      }
      return;
    }

    // 2. Separator Modal Interaction
    if (separatorModalOpen) {
      if (key.escape) {
        setSeparatorModalOpen(false);
        return;
      }
      if (key.upArrow) {
        setSeparatorIndex(prev => (prev > 0 ? prev - 1 : separatorStyles.length - 1));
        return;
      }
      if (key.downArrow) {
        setSeparatorIndex(prev => (prev < separatorStyles.length - 1 ? prev + 1 : 0));
        return;
      }
      if (key.return) {
        const chosenStyle = separatorStyles[separatorIndex] || 'pipe';
        setConfig({ ...config, separator: chosenStyle });
        setStatusMessage(`✓ Changed separator to "${chosenStyle}"`);
        setSeparatorModalOpen(false);
        return;
      }
      return;
    }

    // 3. Theme Modal Interaction
    if (themeModalOpen) {
      if (key.escape) {
        setThemeModalOpen(false);
        return;
      }
      if (key.upArrow) {
        setThemeIndex(prev => (prev > 0 ? prev - 1 : themeKeys.length - 1));
        return;
      }
      if (key.downArrow) {
        setThemeIndex(prev => (prev < themeKeys.length - 1 ? prev + 1 : 0));
        return;
      }
      if (key.return) {
        const chosenTheme = themeKeys[themeIndex] || 'antigravity-neon';
        setConfig({ ...config, theme: chosenTheme });
        setStatusMessage(`✓ Changed theme to "${chosenTheme}"`);
        setThemeModalOpen(false);
        return;
      }
      return;
    }

    // 4. Language Modal Interaction
    if (languageModalOpen) {
      if (key.escape) {
        setLanguageModalOpen(false);
        return;
      }
      if (key.upArrow) {
        setLanguageIndex(prev => (prev > 0 ? prev - 1 : availableLocales.length - 1));
        return;
      }
      if (key.downArrow) {
        setLanguageIndex(prev => (prev < availableLocales.length - 1 ? prev + 1 : 0));
        return;
      }
      if (key.return) {
        const chosenLang = availableLocales[languageIndex] || 'en';
        setConfig({ ...config, language: chosenLang as SupportedLocale });
        setStatusMessage(`✓ Changed language to "${chosenLang}"`);
        setLanguageModalOpen(false);
        return;
      }
      return;
    }

    // Standard Main Dashboard Keybindings
    if (input === 'q' || input === 'Q' || key.escape || (key.ctrl && input === 'c')) {
      if (onExit) onExit();
      exit();
      return;
    }

    if (key.tab) {
      setActivePane(prev => (prev === 'left' ? 'right' : 'left'));
      return;
    }

    if (input === 'p' || input === 'P') {
      const activeIdx = presetNames.indexOf(config.activePreset || 'default');
      setPresetIndex(activeIdx >= 0 ? activeIdx : 0);
      setPresetModalOpen(true);
      return;
    }

    if (input === 'x' || input === 'X') {
      const activeIdx = separatorStyles.indexOf(config.separator || 'slant');
      setSeparatorIndex(activeIdx >= 0 ? activeIdx : 0);
      setSeparatorModalOpen(true);
      return;
    }

    if (input === 't' || input === 'T') {
      const activeIdx = themeKeys.indexOf(config.theme || 'antigravity-neon');
      setThemeIndex(activeIdx >= 0 ? activeIdx : 0);
      setThemeModalOpen(true);
      return;
    }

    if (input === 'l' || input === 'L') {
      const activeIdx = availableLocales.indexOf(config.language || 'en');
      setLanguageIndex(activeIdx >= 0 ? activeIdx : 0);
      setLanguageModalOpen(true);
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

    if (key.upArrow && key.shift) {
      // Reorder widget UP
      if (selectedIndex > 0) {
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

    if (key.downArrow && key.shift) {
      // Reorder widget DOWN
      if (selectedIndex < widgets.length - 1) {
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

    if (key.upArrow) {
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : widgets.length - 1));
      return;
    }

    if (key.downArrow) {
      setSelectedIndex(prev => (prev < widgets.length - 1 ? prev + 1 : 0));
      return;
    }

    if (input === ' ') {
      // Toggle widget enabled
      if (selectedWidget) {
        const nextWidgets = widgets.map((w, idx) =>
          idx === selectedIndex ? { ...w, enabled: !w.enabled } : w
        );
        setConfig({ ...config, widgets: nextWidgets });
        setStatusMessage(`Toggled "${selectedWidget.id}" ${!selectedWidget.enabled ? 'ON' : 'OFF'}`);
      }
      return;
    }
  });

  return (
    <Box flexDirection="column" padding={1} width="100%">
      <Header activePreset={config.activePreset || 'default'} />
      <LivePreview config={config} />

      {presetModalOpen ? (
        <Box justifyContent="center" marginY={1}>
          <PresetModal config={config} selectedIndex={presetIndex} />
        </Box>
      ) : separatorModalOpen ? (
        <Box justifyContent="center" marginY={1}>
          <SeparatorModal config={config} selectedIndex={separatorIndex} />
        </Box>
      ) : themeModalOpen ? (
        <Box justifyContent="center" marginY={1}>
          <ThemeModal config={config} selectedIndex={themeIndex} />
        </Box>
      ) : languageModalOpen ? (
        <Box justifyContent="center" marginY={1}>
          <LanguageModal config={config} selectedIndex={languageIndex} />
        </Box>
      ) : (
        <Box flexDirection="row" justifyContent="space-between" width="100%">
          <WidgetList
            widgets={widgets}
            selectedIndex={selectedIndex}
            isActivePane={activePane === 'left'}
            width="48%"
          />
          <Inspector
            config={config}
            selectedWidget={selectedWidget}
            isActivePane={activePane === 'right'}
            width="48%"
          />
        </Box>
      )}

      <Footer statusMessage={statusMessage} />
    </Box>
  );
};
