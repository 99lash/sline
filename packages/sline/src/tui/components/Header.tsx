import React from 'react';
import { Box, Text } from 'ink';

interface HeaderProps {
  activePreset: string;
  version?: string;
}

export const Header: React.FC<HeaderProps> = ({ activePreset, version = '1.0.0' }) => {
  return (
    <Box
      borderStyle="round"
      borderColor="#57caff"
      paddingX={1}
      justifyContent="space-between"
      width="100%"
    >
      <Text bold color="#57caff">
        🌌 Antigravity Statusline Manager (sline) <Text color="gray">v{version}</Text>
      </Text>
      <Text color="#5cdb6d">
        [Preset: <Text bold color="#ffd427">{activePreset}</Text>]
      </Text>
    </Box>
  );
};
