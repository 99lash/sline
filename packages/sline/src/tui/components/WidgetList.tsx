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
  const rawName = meta?.displayName || (meta as any)?.name || (widget as any).name || widget.label || widget.id;
  // Clean text titles: strip emoji and miscellaneous symbols
  const cleanName = String(rawName)
    .replace(/[\p{Extended_Pictographic}\u2600-\u27BF]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  const name = cleanName || widget.id;
  const description = meta?.description || (widget.type === 'command' ? (widget as any).command || 'Custom shell command widget' : name);

  return {
    id: widget.id,
    name,
    category,
    description,
    icon: ''
  };
}

/**
 * Returns the 26 canonical standard widgets from STANDARD_WIDGETS,
 * excluding newline aliases and layout segments ('n', 'newline').
 */
export function getCanonicalStandardWidgets() {
  if (!Array.isArray(STANDARD_WIDGETS)) return [];
  return STANDARD_WIDGETS.filter(
    (def) => def.id !== 'n' && def.id !== 'newline' && def.category !== 'layout'
  );
}

/**
 * Orders widgets with active (enabled) widgets first in statusline order,
 * followed by inactive widgets, ensuring all 26 canonical standard widgets
 * are present in the catalog while preserving any custom widget configs.
 */
export function orderWidgetsEnabledFirst(widgets: WidgetConfig[] = []): WidgetConfig[] {
  const canonical = getCanonicalStandardWidgets();
  const inputWidgets = Array.isArray(widgets) ? widgets : [];

  const enabledWidgets: WidgetConfig[] = [];
  const seenIds = new Set<string>();

  // Filter duplicate aliases like 'n' if 'newline' is present in input
  const hasNewline = inputWidgets.some(w => w?.id === 'newline');

  // 1. First collect all enabled widgets in their rendered statusline order
  for (const w of inputWidgets) {
    if (!w || !w.id) continue;
    if (w.id === 'n' && hasNewline) continue;
    if (w.enabled && !seenIds.has(w.id)) {
      enabledWidgets.push({ ...w });
      seenIds.add(w.id);
    }
  }

  // 2. Collect disabled widgets that were in the input (preserving custom options/widgets)
  const disabledWidgets: WidgetConfig[] = [];
  for (const w of inputWidgets) {
    if (!w || !w.id) continue;
    if (w.id === 'n' && hasNewline) continue;
    if (!w.enabled && !seenIds.has(w.id)) {
      disabledWidgets.push({ ...w, enabled: false });
      seenIds.add(w.id);
    }
  }

  // 3. Append remaining standard widgets that were not in the input catalog
  for (const std of canonical) {
    if (!seenIds.has(std.id)) {
      disabledWidgets.push({
        id: std.id,
        enabled: false
      });
      seenIds.add(std.id);
    }
  }

  return [...enabledWidgets, ...disabledWidgets];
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
  title?: string;
  isActivePane?: boolean;
  width?: number | string;
  windowSize?: number;
}

export const WidgetList: React.FC<WidgetListProps> = ({
  widgets,
  selectedIndex,
  title = 'Active Widgets',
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
          {title} ({widgets.filter(w => w.enabled).length}/{widgets.length})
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
