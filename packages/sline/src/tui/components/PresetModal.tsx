import React from 'react';
import { Box, Text } from 'ink';
import type { SlineConfig } from '@sline/core';

interface PresetModalProps {
  config: SlineConfig;
  selectedIndex: number;
}

export const PresetModal: React.FC<PresetModalProps> = ({ config, selectedIndex }) => {
  const presetNames = Array.from(new Set(['default', ...Object.keys(config.presets || {})]));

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
          Select a Statusline Preset:
        </Text>
      </Box>

      {presetNames.map((name, idx) => {
        const isSelected = idx === selectedIndex;
        const isActive = config.activePreset === name;
        const p = config.presets?.[name];
        const theme = p?.theme || (name === 'default' ? config.theme : 'default');

        return (
          <Box key={name}>
            <Text
              bold={isSelected}
              color={isSelected ? 'white' : '#d4d4d4'}
            >
              {isSelected ? '❯ ' : '  '}
              {name.padEnd(16)} <Text color="#737373">[Theme: {theme}]</Text>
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
