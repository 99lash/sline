import React from 'react';
import { Box, Text } from 'ink';

export interface FooterAction {
  key: string;
  label: string;
}

export const WIDGET_FOOTER_ACTIONS: FooterAction[] = [
  { key: '[Space]', label: 'Toggle' },
  { key: '[Shift+↑/↓]', label: 'Reorder' },
  { key: '[T]', label: 'Theme' },
  { key: '[P]', label: 'Presets' },
  { key: '[X]', label: 'Sep' },
  { key: '[L]', label: 'Lang' },
  { key: '[S]', label: 'Save' },
  { key: '[Q]', label: 'Quit' }
];

export const SETTINGS_FOOTER_ACTIONS: FooterAction[] = [
  { key: '[↑/↓]', label: 'Navigate' },
  { key: '[Enter]', label: 'Apply' },
  { key: '[Esc]', label: 'Cancel' }
];

export const PRESET_FOOTER_ACTIONS: FooterAction[] = [
  { key: '[↑/↓]', label: 'Navigate' },
  { key: '[Enter]', label: 'Apply' },
  { key: '[N]', label: 'New Preset' },
  { key: '[E]', label: 'Edit Preset' },
  { key: '[D]', label: 'Delete Preset' },
  { key: '[Esc]', label: 'Cancel' }
];

export const WIZARD_HUB_FOOTER_ACTIONS: FooterAction[] = [
  { key: '[↑/↓]', label: 'Navigate' },
  { key: '[Enter]', label: 'Edit' },
  { key: '[S]', label: 'Save & Apply' },
  { key: '[Esc]', label: 'Cancel' }
];

export const WIZARD_NAME_FOOTER_ACTIONS: FooterAction[] = [
  { key: '[Enter]', label: 'Confirm' },
  { key: '[Esc]', label: 'Back' }
];

export const WIZARD_WIDGETS_FOOTER_ACTIONS: FooterAction[] = [
  { key: '[↑/↓]', label: 'Navigate' },
  { key: '[Space]', label: 'Toggle' },
  { key: '[Shift+↑/↓]', label: 'Reorder' },
  { key: '[Enter]', label: 'Done' },
  { key: '[Esc]', label: 'Cancel' }
];

export const WIZARD_PICKER_FOOTER_ACTIONS: FooterAction[] = [
  { key: '[↑/↓]', label: 'Navigate' },
  { key: '[Enter]', label: 'Apply' },
  { key: '[Esc]', label: 'Back' }
];

export const WIZARD_FOOTER_ACTIONS: FooterAction[] = WIZARD_HUB_FOOTER_ACTIONS;

export const FOOTER_ACTIONS = WIDGET_FOOTER_ACTIONS;

export interface FooterProps {
  statusMessage?: string;
  actions?: FooterAction[];
}

export const Footer: React.FC<FooterProps> = ({ statusMessage, actions = WIDGET_FOOTER_ACTIONS }) => {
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
        {actions.map(action => (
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
