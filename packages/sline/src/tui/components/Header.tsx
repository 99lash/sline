import React from 'react';
import { Box, Text, useStdout } from 'ink';

export function shouldRenderFullBanner(columns: number = 80): boolean {
  return columns >= 70;
}

export const SLINE_ASCII_LOGO = `
     ▗▄▖    █                 
     ▝▜▌    ▀                 
▗▟██▖ ▐▌   ██  ▐▙██▖ ▟█▙      
▐▙▄▖▘ ▐▌    █  ▐▛ ▐▌▐▙▄▟▌     
 ▀▀█▖ ▐▌    █  ▐▌ ▐▌▐▛▀▀▘     
▐▄▄▟▌ ▐▙▄ ▗▄█▄▖▐▌ ▐▌▝█▄▄▌     
 ▀▀▀   ▀▀ ▝▀▀▀▘▝▘ ▝▘ ▝▀▀      
                         ▀▀▀▀▀`.trim();

interface HeaderProps {
  activePreset: string;
  theme?: string;
  version?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activePreset,
  theme = 'default',
  version = '1.0.0'
}) => {
  const { stdout } = useStdout();
  const columns = stdout?.columns || 80;
  const showFull = shouldRenderFullBanner(columns);

  if (!showFull) {
    return (
      <Box
        borderStyle="single"
        borderColor="#3f3f46"
        paddingX={1}
        width="100%"
        justifyContent="space-between"
      >
        <Text bold color="white">
          sline <Text color="gray">v{version}</Text>
        </Text>
        <Text color="#a3a3a3">
          [Preset: <Text bold color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text>]
        </Text>
      </Box>
    );
  }

  return (
    <Box
      borderStyle="single"
      borderColor="#3f3f46"
      paddingX={1}
      paddingY={0}
      width="100%"
      justifyContent="space-between"
    >
      <Box marginRight={2}>
        <Text color="white">{SLINE_ASCII_LOGO}</Text>
      </Box>
      <Box flexDirection="column" justifyContent="center">
        <Text bold color="white">
          sline <Text color="gray">v{version}</Text>
        </Text>
        <Text color="#a3a3a3">Statusline Configuration Manager</Text>
        <Text color="#737373">
          Preset: <Text color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text>
        </Text>
        <Text color="#525252">Target: Antigravity CLI (3-tier synced)</Text>
      </Box>
    </Box>
  );
};
