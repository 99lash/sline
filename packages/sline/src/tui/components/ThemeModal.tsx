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
      borderStyle="double"
      borderColor="#5cdb6d"
      paddingX={2}
      paddingY={1}
      width="80%"
    >
      <Box marginBottom={1}>
        <Text bold color="#5cdb6d">
          🎨 Select a Color Theme:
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
              color={isSelected ? '#57caff' : isActive ? '#5cdb6d' : 'white'}
            >
              {isSelected ? '❯ ' : '  '}
              {key.padEnd(20)}{' '}
              <Text color="gray">
                ({t?.displayName || key})
              </Text>
              {isActive ? ' (active)' : ''}
            </Text>
          </Box>
        );
      })}

      <Box marginTop={1}>
        <Text color="gray">
          [↑/↓] Navigate   [Enter] Select Theme   [Esc] Cancel
        </Text>
      </Box>
    </Box>
  );
};
