import React from 'react';
import { Box, Text, useStdout } from 'ink';

export type HeaderLayout = 'row' | 'column' | 'compact';

export function shouldRenderFullBanner(columns: number = 80): boolean {
  return columns >= 70;
}

export function shouldRenderAsciiLogo(columns: number = 80): boolean {
  return columns >= 34;
}

export function getHeaderLayout(columns: number = 80): HeaderLayout {
  if (columns >= 70) return 'row';
  if (columns >= 34) return 'column';
  return 'compact';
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

export function formatAsciiLogo(logo: string = SLINE_ASCII_LOGO): string {
  return logo
    .split('\n')
    .map((line) => {
      const trimmed = line.trimEnd();
      // Replace leading spaces with non-breaking spaces on trailing underscore cursor line
      // to prevent wrap-ansi / terminal word-wrapping from dropping "_" to column 0
      const match = trimmed.match(/^(\s+)(▀+)$/);
      if (match && match[1] && match[2]) {
        return '\u00A0'.repeat(match[1].length) + match[2];
      }
      return trimmed;
    })
    .join('\n');
}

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
  version = '1.0.2',
  columns
}) => {
  const { stdout } = useStdout();
  const effectiveColumns = columns ?? stdout?.columns ?? 80;
  const layout = getHeaderLayout(effectiveColumns);
  const cleanLogo = formatAsciiLogo(SLINE_ASCII_LOGO);

  if (layout === 'compact') {
    return (
      <Box flexDirection="column">
        <Text bold color="white">
          sline <Text color="#737373">{`v${version}`}</Text>
        </Text>
        <Box flexWrap="wrap">
          <Text color="#737373">
            Preset: <Text color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text> │ Lang: <Text color="white">{language}</Text>
          </Text>
        </Box>
      </Box>
    );
  }

  if (layout === 'column') {
    return (
      <Box flexDirection="column">
        <Box flexShrink={0} width={30}>
          <Text color="white">{cleanLogo}</Text>
        </Box>
        <Box flexDirection="column" marginTop={1}>
          <Text bold color="white">
            sline <Text color="#737373">{`v${version}`}</Text>
          </Text>
          <Box flexWrap="wrap">
            <Text color="#737373">
              Preset: <Text color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text> │ Lang: <Text color="white">{language}</Text>
            </Text>
          </Box>
        </Box>
      </Box>
    );
  }

  return (
    <Box flexDirection="row" alignItems="center">
      <Box flexShrink={0} width={30}>
        <Text color="white">{cleanLogo}</Text>
      </Box>
      <Box marginLeft={3} flexDirection="column" justifyContent="center">
        <Text bold color="white">
          sline <Text color="#737373">{`v${version}`}</Text>
        </Text>
        <Box flexWrap="wrap">
          <Text color="#737373">
            Preset: <Text color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text> │ Lang: <Text color="white">{language}</Text>
          </Text>
        </Box>
      </Box>
    </Box>
  );
};

