import React from 'react';
import { Box, Text } from 'ink';

export interface SelectionItem {
  id: string;
  title: string;
  subtitle?: string;
  active?: boolean;
}

export interface SelectionListProps {
  title: string;
  items: SelectionItem[];
  selectedIndex: number;
  width?: number | string;
  windowSize?: number;
}

export interface SelectionWindowingResult<T> {
  startIndex: number;
  endIndex: number;
  itemsAbove: number;
  itemsBelow: number;
  visibleItems: T[];
}

export function computeSelectionWindow<T>(
  items: T[],
  selectedIndex: number,
  windowSize: number = 8
): SelectionWindowingResult<T> {
  const total = items.length;
  if (total <= windowSize) {
    return {
      startIndex: 0,
      endIndex: total,
      itemsAbove: 0,
      itemsBelow: 0,
      visibleItems: items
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
  const visibleItems = items.slice(startIndex, endIndex);

  return {
    startIndex,
    endIndex,
    itemsAbove,
    itemsBelow,
    visibleItems
  };
}

export function getSelectionItemBadge(opts: { isSavedActive: boolean; isHovered: boolean }): { text: string; color: string } | undefined {
  if (opts.isSavedActive) {
    return { text: '(active)', color: '#5cdb6d' }; // green
  }
  if (opts.isHovered) {
    return { text: '(preview)', color: '#e5c07b' }; // yellow
  }
  return undefined;
}

export const SelectionList: React.FC<SelectionListProps> = ({
  title,
  items,
  selectedIndex,
  width = '100%',
  windowSize = 8
}) => {
  const { startIndex, itemsAbove, itemsBelow, visibleItems } = computeSelectionWindow(
    items,
    selectedIndex,
    windowSize
  );

  return (
    <Box flexDirection="column" paddingX={1} width={width}>
      <Box marginBottom={1}>
        <Text bold color="white">
          {`${title} (${items.length} available)`}
        </Text>
      </Box>

      {itemsAbove > 0 && (
        <Box>
          <Text color="#525252">{`  ... and ${itemsAbove} more items`}</Text>
        </Box>
      )}

      {visibleItems.map((item, localIdx) => {
        const globalIdx = startIndex + localIdx;
        const isSelected = globalIdx === selectedIndex;
        const formattedSubtitle = item.subtitle
          ? (item.subtitle.startsWith('↳') ? item.subtitle : `↳ ${item.subtitle}`)
          : undefined;
        const badge = getSelectionItemBadge({ isSavedActive: Boolean(item.active), isHovered: isSelected });

        if (isSelected) {
          return (
            <Box key={item.id} flexDirection="column">
              <Text bold color="white">
                {`❯ ${item.title}`}
                {badge ? <Text color={badge.color}>{` ${badge.text}`}</Text> : null}
              </Text>
              {formattedSubtitle ? (
                <Box paddingLeft={2}>
                  <Text color="#737373">{formattedSubtitle}</Text>
                </Box>
              ) : null}
            </Box>
          );
        }

        return (
          <Box key={item.id}>
            <Text color="#d4d4d4">
              {`  ${item.title}`}
              {badge ? <Text color={badge.color}>{` ${badge.text}`}</Text> : null}
            </Text>
          </Box>
        );
      })}

      {itemsBelow > 0 && (
        <Box>
          <Text color="#525252">{`  ... and ${itemsBelow} more items`}</Text>
        </Box>
      )}
    </Box>
  );
};
