import React from 'react';
import { getAvailableLocales, type SlineConfig } from '@sline/core';
import { SelectionList } from './SelectionList.js';

export interface LanguageModalProps {
  config: SlineConfig;
  selectedIndex: number;
  windowSize?: number;
  width?: number | string;
}

const LOCALE_LABELS: Record<string, string> = {
  'en': 'English (en / us)',
  'zh-tw': '繁體中文 (zh-tw)',
  'ja': '日本語 (ja / jp)',
  'tl': 'Tagalog / Filipino (tl / fil)',
  'es': 'Español (es)'
};

export const LanguageModal: React.FC<LanguageModalProps> = ({
  config,
  selectedIndex,
  windowSize,
  width
}) => {
  const locales = getAvailableLocales();
  const items = locales.map(loc => {
    const label = LOCALE_LABELS[loc] || loc;
    return {
      id: loc,
      title: `${loc.padEnd(8)} (${label})`,
      active: config.language === loc
    };
  });

  return (
    <SelectionList
      title="Language / 選擇語系 / 言語の選擇"
      items={items}
      selectedIndex={selectedIndex}
      windowSize={windowSize}
      width={width}
    />
  );
};
