import React from 'react';
import { Box, Text } from 'ink';
import { BUILTIN_THEMES, type SlineConfig } from '@sline/core';

interface ThemeModalProps {
  config: SlineConfig;
  selectedIndex: number;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({ config, selectedIndex }) => {
  const themeKeys = Object.keys(BUILTIN_THEMES);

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
          Select a Color Theme:
        </Text>
      </Box>

      {themeKeys.map((key, idx) => {
        const isSelected = idx === selectedIndex;
        const isActive = config.theme === key;
        const t = (BUILTIN_THEMES as Record<string, any>)[key];

        return (
          <Box key={key}>
            <Text
              bold={isSelected}
              color={isSelected ? 'white' : '#d4d4d4'}
            >
              {isSelected ? '❯ ' : '  '}
              {key.padEnd(20)}{' '}
              <Text color="#737373">
                ({t?.displayName || key})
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
