import React from 'react';
import { Box, Text, useStdout } from 'ink';
import type { SlineConfig } from '@sline/core';
import { renderStatuslineSync } from '../../hook/render.js';

interface LivePreviewProps {
  config: SlineConfig;
  columns?: number;
}

export const LivePreview: React.FC<LivePreviewProps> = ({ config, columns }) => {
  const { stdout } = useStdout();
  const effectiveCols = columns ?? stdout?.columns ?? 80;
  const termWidth = Math.max(40, effectiveCols - 6);

  const mockPayload = {
    terminal_width: termWidth,
    spread: true,
    model: { display_name: 'Gemini 3.5 Flash (High)' },
    context_usage: { percentage: 42 },
    agent_state: 'working',
    subagent_count: 2,
    background_task_count: 1,
    plan_tier: 'Ultra'
  };

  const rendered = renderStatuslineSync(config, mockPayload, { spread: true });

  return (
    <Box
      flexDirection="column"
      borderStyle="single"
      borderColor="#3f3f46"
      paddingX={1}
      paddingY={0}
      width="100%"
      marginBottom={1}
    >
      <Text bold color="white">
        ❯ STATUSLINE PREVIEW:
      </Text>
      <Box marginY={0}>
        <Text>{rendered}</Text>
      </Box>
    </Box>
  );
};
