import React from 'react';
import { BUILTIN_THEMES, type SlineConfig } from '@sline/core';
import { SelectionList } from './SelectionList.js';

export interface ThemeModalProps {
  config: SlineConfig;
  selectedIndex: number;
  windowSize?: number;
  width?: number | string;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({
  config,
  selectedIndex,
  windowSize,
  width
}) => {
  const themeKeys = Object.keys(BUILTIN_THEMES);
  const items = themeKeys.map(key => {
    const t = (BUILTIN_THEMES as Record<string, any>)[key];
    return {
      id: key,
      title: `${key.padEnd(20)} (${t?.displayName || key})`,
      subtitle: t?.description ? `↳ ${t.description}` : undefined,
      active: config.theme === key
    };
  });

  return (
    <SelectionList
      title="Color Themes"
      items={items}
      selectedIndex={selectedIndex}
      windowSize={windowSize}
      width={width}
    />
  );
};
