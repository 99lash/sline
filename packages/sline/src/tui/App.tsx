import React, { useState } from 'react';
import { Box, useInput, useApp } from 'ink';
import { loadConfig, saveConfig, applyPreset, type SlineConfig } from '@sline/core';
import { Header } from './components/Header.js';
import { LivePreview } from './components/LivePreview.js';
import { WidgetList } from './components/WidgetList.js';
import { Inspector } from './components/Inspector.js';
import { Footer } from './components/Footer.js';
import { PresetModal } from './components/PresetModal.js';
import { syncAntigravitySettings, registerTrustedHook } from '../adapters/index.js';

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
  const [statusMessage, setStatusMessage] = useState<string | undefined>(undefined);

  const widgets = config.widgets || [];
  const selectedWidget = widgets[selectedIndex];
  const presetNames = Array.from(new Set(['default', ...Object.keys(config.presets || {})]));

  useInput((input, key) => {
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
      setPresetModalOpen(true);
      return;
    }

    if (input === 's' || input === 'S') {
      try {
        saveConfig(config);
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
