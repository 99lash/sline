import React from 'react';
import { Box, Text } from 'ink';
import type { SlineConfig } from '@sline/core';
import { renderStatuslineSync } from '../../hook/render.js';

interface LivePreviewProps {
  config: SlineConfig;
}

export const LivePreview: React.FC<LivePreviewProps> = ({ config }) => {
  const mockPayload = {
    model: { display_name: 'Gemini 3.5 Flash (High)' },
    context_usage: { percentage: 42 },
    agent_state: 'working',
    subagent_count: 2,
    background_task_count: 1,
    plan_tier: 'Ultra'
  };

  const rendered = renderStatuslineSync(config, mockPayload);

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="#ff7daf"
      paddingX={1}
      paddingY={0}
      width="100%"
      marginBottom={1}
    >
      <Text bold color="#ffd427">
        ❯ LIVE STATUSLINE PREVIEW:
      </Text>
      <Box marginY={0}>
        <Text>{rendered}</Text>
      </Box>
    </Box>
  );
};
