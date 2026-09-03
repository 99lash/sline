import React from 'react';
import { Box, Text, useStdout } from 'ink';

export function shouldRenderFullBanner(columns: number = 80): boolean {
  return columns >= 70;
}

export const SLINE_ASCII_LOGO = `
      ▐▌    █                 
      ▐▌    ▀                 
▗▟██▖ ▐▌   ██  ▐▙██▖ ▟█▙      
▐▙▄▖▘ ▐▌    █  ▐▛ ▐▌▐▙▄▟▌     
 ▀▀█▖ ▐▌    █  ▐▌ ▐▌▐▛▀▀▘     
▐▄▄▟▌ ▐▙▄ ▗▄█▄▖▐▌ ▐▌▝█▄▄▌     
 ▀▀▀   ▀▀ ▝▀▀▀▘▝▘ ▝▘ ▝▀▀      
                         ▀▀▀▀▀`.replace(/^\n/, '');

export interface HeaderProps {
  activePreset: string;
  theme?: string;
  language?: string;
  version?: string;
  columns?: number;
}

export const Header: React.FC<HeaderProps> = ({
  activePreset,
  theme = 'default',
  language = 'en',
  version = '1.0.0',
  columns
}) => {
  const { stdout } = useStdout();
  const effectiveColumns = columns ?? stdout?.columns ?? 80;
  const showFull = shouldRenderFullBanner(effectiveColumns);

  if (!showFull) {
    return (
      <Box>
        <Text bold color="white">
          sline <Text color="#737373">{`v${version}`}</Text>{' '}
          <Text color="#737373">
            │ Preset: <Text color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text> │ Lang: <Text color="white">{language}</Text>
          </Text>
        </Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="row" alignItems="center">
      <Text color="white">{SLINE_ASCII_LOGO}</Text>
      <Box marginLeft={3} flexDirection="column" justifyContent="center">
        <Text bold color="white">
          sline <Text color="#737373">{`v${version}`}</Text>
        </Text>
        <Text color="#737373">
          Preset: <Text color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text> │ Lang: <Text color="white">{language}</Text>
        </Text>
      </Box>
    </Box>
  );
};

