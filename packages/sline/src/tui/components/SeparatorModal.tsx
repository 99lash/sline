import React from 'react';
import { Box, Text } from 'ink';
import { SEPARATORS, type SlineConfig, type SeparatorStyle } from '@sline/core';

interface SeparatorModalProps {
  config: SlineConfig;
  selectedIndex: number;
}

export const SeparatorModal: React.FC<SeparatorModalProps> = ({ config, selectedIndex }) => {
  const styles = Object.keys(SEPARATORS) as SeparatorStyle[];

  return (
    <Box
      flexDirection="column"
      borderStyle="double"
      borderColor="#57caff"
      paddingX={2}
      paddingY={1}
      width="80%"
    >
      <Box marginBottom={1}>
        <Text bold color="#57caff">
          ❖ Select a Statusline Badge Separator:
        </Text>
      </Box>

      {styles.map((style, idx) => {
        const isSelected = idx === selectedIndex;
        const isActive = config.separator === style;
        const s = SEPARATORS[style];

        return (
          <Box key={style}>
            <Text
              bold={isSelected}
              color={isSelected ? '#57caff' : isActive ? '#5cdb6d' : 'white'}
            >
              {isSelected ? '❯ ' : '  '}
              {style.padEnd(12)}{' '}
              <Text color="gray">
                Preview: Model{s.left}Quota{s.left}Git
              </Text>
              {isActive ? ' (active)' : ''}
            </Text>
          </Box>
        );
      })}

      <Box marginTop={1}>
        <Text color="gray">
          [↑/↓] Navigate   [Enter] Select Separator   [Esc] Cancel
        </Text>
      </Box>
    </Box>
  );
};
