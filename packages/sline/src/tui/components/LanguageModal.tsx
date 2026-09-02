import React from 'react';
import { Box, Text } from 'ink';
import { getAvailableLocales, type SlineConfig, type SupportedLocale } from '@sline/core';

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
      borderStyle="double"
      borderColor="#ffd427"
      paddingX={2}
      paddingY={1}
      width="80%"
    >
      <Box marginBottom={1}>
        <Text bold color="#ffd427">
          🌐 Select Language / 選擇語系 / 言語の選択:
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
              color={isSelected ? '#57caff' : isActive ? '#5cdb6d' : 'white'}
            >
              {isSelected ? '❯ ' : '  '}
              {loc.padEnd(8)}{' '}
              <Text color="gray">
                ({label})
              </Text>
              {isActive ? ' (active)' : ''}
            </Text>
          </Box>
        );
      })}

      <Box marginTop={1}>
        <Text color="gray">
          [↑/↓] Navigate   [Enter] Select Language   [Esc] Cancel
        </Text>
      </Box>
    </Box>
  );
};
