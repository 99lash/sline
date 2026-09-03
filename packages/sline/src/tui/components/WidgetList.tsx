import React from 'react';
import { Box, Text } from 'ink';
import { STANDARD_WIDGETS, type WidgetConfig } from '@sline/core';

export interface WidgetDisplayMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
}

export function getWidgetDisplayMeta(widget: WidgetConfig): WidgetDisplayMeta {
  const meta = Array.isArray(STANDARD_WIDGETS)
    ? STANDARD_WIDGETS.find((def) => def.id === widget.id)
    : (STANDARD_WIDGETS as Record<string, any>)[widget.id];

  const category = meta?.category || (widget.type === 'command' ? 'custom' : 'widget');
  const name = meta?.displayName || (meta as any)?.name || widget.id;
  const description = meta?.description || (widget.type === 'command' ? (widget as any).command || 'Custom shell command widget' : name);

  return {
    id: widget.id,
    name,
    category,
    description,
    icon: ''
  };
}

export interface WindowingResult {
  startIndex: number;
  endIndex: number;
  itemsAbove: number;
  itemsBelow: number;
  visibleWidgets: WidgetConfig[];
}

export function computeWidgetWindow(
  widgets: WidgetConfig[],
  selectedIndex: number,
  windowSize: number = 8
): WindowingResult {
  const total = widgets.length;
  if (total <= windowSize) {
    return {
      startIndex: 0,
      endIndex: total,
      itemsAbove: 0,
      itemsBelow: 0,
      visibleWidgets: widgets
    };
  }

  const safeSelected = Math.max(0, Math.min(selectedIndex, total - 1));
  const halfWindow = Math.floor(windowSize / 2);

  let startIndex = safeSelected - halfWindow;
  if (startIndex + windowSize > total) {
    startIndex = total - windowSize;
  }
  if (startIndex < 0) {
    startIndex = 0;
  }

  const endIndex = Math.min(total, startIndex + windowSize);
  const itemsAbove = startIndex;
  const itemsBelow = total - endIndex;
  const visibleWidgets = widgets.slice(startIndex, endIndex);

  return {
    startIndex,
    endIndex,
    itemsAbove,
    itemsBelow,
    visibleWidgets
  };
}

export interface WidgetListProps {
  widgets: WidgetConfig[];
  selectedIndex: number;
  isActivePane?: boolean;
  width?: number | string;
  windowSize?: number;
}

export const WidgetList: React.FC<WidgetListProps> = ({
  widgets,
  selectedIndex,
  width = '100%',
  windowSize = 8
}) => {
  const { startIndex, itemsAbove, itemsBelow, visibleWidgets } = computeWidgetWindow(
    widgets,
    selectedIndex,
    windowSize
  );

  return (
    <Box
      flexDirection="column"
      paddingX={1}
      width={width}
    >
      <Box marginBottom={1}>
        <Text bold color="white">
          Active Widgets ({widgets.filter(w => w.enabled).length}/{widgets.length})
        </Text>
      </Box>

      {itemsAbove > 0 && (
        <Box>
          <Text color="#525252">  ... and {itemsAbove} more widgets</Text>
        </Box>
      )}

      {visibleWidgets.map((w, localIdx) => {
        const globalIdx = startIndex + localIdx;
        const isSelected = globalIdx === selectedIndex;
        const meta = getWidgetDisplayMeta(w);
        const check = w.enabled ? '[✓]' : '[ ]';
        const num = (globalIdx + 1).toString().padStart(2, '0');

        if (isSelected) {
          return (
            <Box key={w.id || globalIdx} flexDirection="column">
              <Text bold color="white">{isSelected ? '❯ ' : '  '}{check} {num}. {meta.name || w.id}</Text>
              <Box paddingLeft={2}>
                <Text color="#737373">
                  ↳ Category: <Text color="#a3a3a3">{meta.category}</Text> │ <Text color="#a3a3a3">{meta.description || meta.name}</Text>
                </Text>
              </Box>
            </Box>
          );
        }

        return (
          <Box key={w.id || globalIdx}>
            <Text color={w.enabled ? '#d4d4d4' : '#525252'}>{'  '}{check} {num}. {meta.name || w.id}</Text>
          </Box>
        );
      })}

      {itemsBelow > 0 && (
        <Box>
          <Text color="#525252">  ... and {itemsBelow} more widgets</Text>
        </Box>
      )}
    </Box>
  );
};
