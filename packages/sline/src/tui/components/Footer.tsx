import React from 'react';
import { Box, Text } from 'ink';

export interface FooterAction {
  key: string;
  label: string;
}

export const FOOTER_ACTIONS: FooterAction[] = [
  { key: '[Space]', label: 'Toggle' },
  { key: '[Shift+↑/↓]', label: 'Reorder' },
  { key: '[T]', label: 'Theme' },
  { key: '[P]', label: 'Presets' },
  { key: '[X]', label: 'Sep' },
  { key: '[L]', label: 'Lang' },
  { key: '[S]', label: 'Save' },
  { key: '[Q]', label: 'Quit' }
];

export interface FooterProps {
  statusMessage?: string;
}

export const Footer: React.FC<FooterProps> = ({ statusMessage }) => {
  return (
    <Box flexDirection="column">
      <Box
        borderStyle="single"
        borderColor="#27272a"
        borderTop
        borderBottom={false}
        borderLeft={false}
        borderRight={false}
        width="100%"
        marginBottom={0}
      />
      {statusMessage && (
        <Box marginBottom={0}>
          <Text bold color="white">
            {statusMessage}
          </Text>
        </Box>
      )}
      <Box flexWrap="wrap" width="100%">
        {FOOTER_ACTIONS.map(action => (
          <Box key={action.key} marginRight={1}>
            <Text>
              <Text bold color="white">{action.key}</Text>
              <Text color="#737373">{'\u00A0' + action.label}</Text>
            </Text>
          </Box>
        ))}
      </Box>
    </Box>
  );
};
