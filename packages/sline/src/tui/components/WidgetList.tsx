import React from 'react';
import { Box, Text } from 'ink';
import { STANDARD_WIDGETS, type WidgetConfig } from '@sline/core';

interface WidgetListProps {
  widgets: WidgetConfig[];
  selectedIndex: number;
  isActivePane: boolean;
  width?: number | string;
}

export const WidgetList: React.FC<WidgetListProps> = ({
  widgets,
  selectedIndex,
  isActivePane,
  width = '50%'
}) => {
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
          Active Widgets ({widgets.filter(w => w.enabled).length}/{widgets.length})
        </Text>
      </Box>

      {widgets.slice(0, 12).map((w, idx) => {
        const isSelected = idx === selectedIndex;
        const meta = (STANDARD_WIDGETS as Record<string, any>)[w.id];
        const icon = meta?.icon || (w.type === 'command' ? '⚡' : '•');
        const check = w.enabled ? '[✓]' : '[ ]';
        const num = (idx + 1).toString().padStart(2, ' ');

        return (
          <Box key={w.id || idx}>
            <Text
              color={isSelected ? '#57caff' : w.enabled ? 'white' : 'gray'}
              bold={isSelected}
            >
              {isSelected ? '❯ ' : '  '}
              <Text color={w.enabled ? '#5cdb6d' : 'gray'}>{check}</Text> {num}. {icon} {w.id}
            </Text>
          </Box>
        );
      })}

      {widgets.length > 12 && (
        <Box marginTop={0}>
          <Text color="gray">  ... and {widgets.length - 12} more widgets</Text>
        </Box>
      )}
    </Box>
  );
};
