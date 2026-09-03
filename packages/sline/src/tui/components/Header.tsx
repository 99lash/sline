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
  version?: string;
  columns?: number;
}

export const Header: React.FC<HeaderProps> = ({
  activePreset,
  theme = 'default',
  version = '1.0.0',
  columns: propColumns
}) => {
  let hookColumns: number | undefined;
  const hasDispatcher = Boolean(
    (React as any).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE?.H ||
    (React as any).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?.ReactCurrentDispatcher?.current
  );

  if (propColumns === undefined && hasDispatcher) {
    try {
      const { stdout } = useStdout();
      hookColumns = stdout?.columns;
    } catch {
      // Non-ink environment
    }
  }

  const columns = propColumns ?? hookColumns ?? 80;
  const showFull = shouldRenderFullBanner(columns);

  if (!showFull) {
    return (
      <Box>
        <Text bold color="white">
          sline CLI <Text color="#737373">{`v${version}`}</Text>{' '}
          <Text color="#737373">
            │ Preset: <Text color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text>
          </Text>
        </Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column">
      <Text color="white">{SLINE_ASCII_LOGO}</Text>
      <Box marginTop={1} flexDirection="column">
        <Text bold color="white">
          sline CLI <Text color="#737373">{`v${version}`}</Text>
        </Text>
        <Text color="#737373">
          Preset: <Text color="white">{activePreset}</Text> │ Theme: <Text color="white">{theme}</Text>
        </Text>
      </Box>
    </Box>
  );
};

