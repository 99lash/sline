import React from 'react';
import { Box, Text } from 'ink';
import { getAvailableLocales, type SlineConfig } from '@sline/core';

interface LanguageModalProps {
  config: SlineConfig;
  selectedIndex: number;
}

const LOCALE_LABELS: Record<string, string> = {
  'en': 'English (en / us)',
  'zh-tw': '繁體中文 (zh-tw)',
  'ja': '日本語 (ja / jp)',
  'tl': 'Tagalog / Filipino (tl / fil)',
  'es': 'Español (es)'
};

export const LanguageModal: React.FC<LanguageModalProps> = ({ config, selectedIndex }) => {
  const locales = getAvailableLocales();

  return (
    <Box
      flexDirection="column"
      borderStyle="single"
      borderColor="#3f3f46"
      paddingX={2}
      paddingY={1}
      width="80%"
    >
      <Box marginBottom={1}>
        <Text bold color="white">
          Select Language / 選擇語系 / 言語の選擇:
        </Text>
      </Box>

      {locales.map((loc, idx) => {
        const isSelected = idx === selectedIndex;
        const isActive = config.language === loc;
        const label = LOCALE_LABELS[loc] || loc;

        return (
          <Box key={loc}>
            <Text
              bold={isSelected}
              color={isSelected ? 'white' : '#d4d4d4'}
            >
              {isSelected ? '❯ ' : '  '}
              {loc.padEnd(8)}{' '}
              <Text color="#737373">
                ({label})
              </Text>
              {isActive && <Text color="#737373"> (active)</Text>}
            </Text>
          </Box>
        );
      })}

      <Box marginTop={1}>
        <Text color="#525252">
          [↑/↓] Navigate   [Enter] Select   [Esc] Cancel
        </Text>
      </Box>
    </Box>
  );
};
