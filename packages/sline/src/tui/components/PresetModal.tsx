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
      borderStyle="double"
      borderColor="#ffd427"
      paddingX={2}
      paddingY={1}
      width="80%"
    >
      <Box marginBottom={1}>
        <Text bold color="#ffd427">
          ★ Select a Statusline Preset:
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
              color={isSelected ? '#57caff' : isActive ? '#5cdb6d' : 'white'}
            >
              {isSelected ? '❯ ' : '  '}
              {name.padEnd(16)} <Text color="gray">[Theme: {theme}]</Text>
              {isActive ? ' (active)' : ''}
            </Text>
          </Box>
        );
      })}

      <Box marginTop={1}>
        <Text color="gray">
          [Enter] Apply Preset   [Esc] Cancel
        </Text>
      </Box>
    </Box>
  );
};
