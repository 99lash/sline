import React from 'react';
import { SEPARATORS, type SlineConfig, type SeparatorStyle } from '@sline/core';
import { SelectionList } from './SelectionList.js';

export interface SeparatorModalProps {
  config: SlineConfig;
  selectedIndex: number;
  windowSize?: number;
  width?: number | string;
}

export const SeparatorModal: React.FC<SeparatorModalProps> = ({
  config,
  selectedIndex,
  windowSize,
  width
}) => {
  const styles = Object.keys(SEPARATORS) as SeparatorStyle[];
  const items = styles.map(style => {
    const s = SEPARATORS[style];
    return {
      id: style,
      title: style.padEnd(12),
      subtitle: `↳ Preview: Model${s.left}Quota${s.left}Git`,
      active: config.separator === style
    };
  });

  return (
    <SelectionList
      title="Badge Separators"
      items={items}
      selectedIndex={selectedIndex}
      windowSize={windowSize}
      width={width}
    />
  );
};
