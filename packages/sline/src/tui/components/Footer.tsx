import React from 'react';
import { Box, Text } from 'ink';

export interface FooterProps {
  statusMessage?: string;
}

export const Footer: React.FC<FooterProps> = ({ statusMessage }) => {
  return (
    <Box flexDirection="column" marginTop={1}>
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
      <Box justifyContent="space-between" width="100%">
        <Text>
          <Text bold color="white">[Space]</Text> <Text color="#737373">Toggle</Text>{'  '}
          <Text bold color="white">[Shift+↑/↓]</Text> <Text color="#737373">Reorder</Text>{'  '}
          <Text bold color="white">[T]</Text> <Text color="#737373">Theme</Text>{'  '}
          <Text bold color="white">[P]</Text> <Text color="#737373">Presets</Text>{'  '}
          <Text bold color="white">[X]</Text> <Text color="#737373">Sep</Text>{'  '}
          <Text bold color="white">[L]</Text> <Text color="#737373">Lang</Text>{'  '}
          <Text bold color="white">[S]</Text> <Text color="#737373">Save</Text>{'  '}
          <Text bold color="white">[Q]</Text> <Text color="#737373">Quit</Text>
        </Text>
      </Box>
    </Box>
  );
};
