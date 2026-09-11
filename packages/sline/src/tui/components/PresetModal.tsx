import React from 'react';
import { BUILTIN_PRESETS, type SlineConfig } from '@sline/core';
import { SelectionList } from './SelectionList.js';

export interface PresetModalProps {
  config: SlineConfig;
  selectedIndex: number;
  windowSize?: number;
  width?: number | string;
}

export const PresetModal: React.FC<PresetModalProps> = ({
  config,
  selectedIndex,
  windowSize,
  width
}) => {
  const presetNames = Array.from(new Set(['default', ...Object.keys(config.presets || {})]));
  const items = presetNames.map(name => {
    const p = config.presets?.[name] || (BUILTIN_PRESETS as Record<string, any>)?.[name];
    const theme = p?.theme || (name === 'default' ? config.theme : 'default');
    return {
      id: name,
      title: `${name.padEnd(16)} [Theme: ${theme}]`,
      subtitle: p?.description ? `↳ ${p.description}` : undefined,
      active: config.activePreset === name
    };
  });

  return (
    <SelectionList
      title="Statusline Presets"
      items={items}
      selectedIndex={selectedIndex}
      windowSize={windowSize}
      width={width}
    />
  );
};
