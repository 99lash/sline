import React from 'react';
import { Box, Text } from 'ink';
import { STANDARD_WIDGETS, BUILTIN_THEMES, type SlineConfig, type WidgetConfig } from '@sline/core';

interface InspectorProps {
  config: SlineConfig;
  selectedWidget?: WidgetConfig;
  isActivePane: boolean;
  width?: number | string;
}

export const Inspector: React.FC<InspectorProps> = ({
  config,
  selectedWidget,
  isActivePane,
  width = '50%'
}) => {
  const meta = selectedWidget ? (STANDARD_WIDGETS as Record<string, any>)[selectedWidget.id] : undefined;
  const themeDef = (BUILTIN_THEMES as Record<string, any>)[config.theme] || { displayName: config.theme };

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={isActivePane ? '#57caff' : 'gray'}
      paddingX={1}
      width={width}
    >
      <Box marginBottom={1}>
        <Text bold color={isActivePane ? '#57caff' : 'white'}>
          Widget & Theme Inspector
        </Text>
      </Box>

      {selectedWidget ? (
        <Box flexDirection="column">
          <Text color="gray">
            Selected: <Text bold color="#57caff">{meta?.icon || '•'} {selectedWidget.id}</Text>
          </Text>
          <Text color="gray">
            Display Name: <Text color="white">{meta?.name || selectedWidget.id}</Text>
          </Text>
          <Text color="gray">
            Category: <Text color="#ffd427">{meta?.category || (selectedWidget.type === 'command' ? 'custom' : 'standard')}</Text>
          </Text>
          <Text color="gray">
            Status: <Text color={selectedWidget.enabled ? '#5cdb6d' : '#ff7daf'}>{selectedWidget.enabled ? 'Enabled' : 'Disabled'}</Text>
          </Text>
          {selectedWidget.type === 'command' && (
            <Text color="gray">
              Command: <Text color="#57caff">{selectedWidget.command}</Text>
            </Text>
          )}
        </Box>
      ) : (
        <Text color="gray">No widget selected</Text>
      )}

      <Box marginY={1}>
        <Text color="gray">────────────────────────────────────────</Text>
      </Box>

      <Box flexDirection="column">
        <Text color="gray">
          Global Theme: <Text bold color="#5cdb6d">{themeDef.displayName || config.theme}</Text>
        </Text>
        <Text color="gray">
          Separator: <Text bold color="#57caff">{config.separator}</Text>
        </Text>
        <Text color="gray">
          Language: <Text bold color="#ffd427">{config.language}</Text>
        </Text>
        <Text color="gray">
          Multi-line Wrap: <Text color="white">{config.wrapping?.mode || 'smart-wrap'} ({config.wrapping?.fallbackWidth || 80} cols)</Text>
        </Text>
      </Box>
    </Box>
  );
};
