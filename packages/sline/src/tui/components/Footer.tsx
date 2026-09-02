import React from 'react';
import { Box, Text } from 'ink';

interface FooterProps {
  statusMessage?: string;
}

export const Footer: React.FC<FooterProps> = ({ statusMessage }) => {
  return (
    <Box flexDirection="column" marginTop={1}>
      {statusMessage && (
        <Box marginBottom={0}>
          <Text bold color="#5cdb6d">
            {statusMessage}
          </Text>
        </Box>
      )}
      <Box justifyContent="space-between" width="100%">
        <Text color="gray">
          <Text color="#57caff">[Space]</Text> Toggle{'  '}
          <Text color="#57caff">[Shift+↑/↓]</Text> Reorder{'  '}
          <Text color="#57caff">[L]</Text> Lang{'  '}
          <Text color="#57caff">[X]</Text> Sep{'  '}
          <Text color="#57caff">[T]</Text> Theme{'  '}
          <Text color="#57caff">[P]</Text> Presets{'  '}
          <Text color="#57caff">[S]</Text> Save{'  '}
          <Text color="#ff7daf">[Q]</Text> Quit
        </Text>
      </Box>
    </Box>
  );
};
