import React from 'react';
import { BUILTIN_PRESETS, type PresetDefinition, type SlineConfig } from '@sline/core';
import { SelectionList } from './SelectionList.js';

export interface PresetModalProps {
  config: SlineConfig;
  selectedIndex: number;
  windowSize?: number;
  width?: number | string;
}

/**
 * Returns the canonical ordered list of preset names (all built-in presets
 * followed by any custom user presets, deduplicated).
 */
export function getPresetNames(config: Pick<SlineConfig, 'presets'>): string[] {
  return Array.from(
    new Set([
      ...Object.keys(BUILTIN_PRESETS),
      ...Object.keys(config.presets || {})
    ])
  );
}

function countEnabledWidgets(preset?: PresetDefinition): number {
  if (!preset || !Array.isArray(preset.widgets)) return 0;
  return preset.widgets.filter(w =>
    typeof w === 'string' ? true : w && w.enabled !== false
  ).length;
}

export const PresetModal: React.FC<PresetModalProps> = ({
  config,
  selectedIndex,
  windowSize,
  width
}) => {
  const presetNames = getPresetNames(config);
  const builtinRecord = BUILTIN_PRESETS as Record<string, PresetDefinition>;

  const items = presetNames.map(name => {
    const isBuiltin = Object.prototype.hasOwnProperty.call(BUILTIN_PRESETS, name);
    const customDef = config.presets?.[name];
    const builtinDef = builtinRecord[name];
    const p = customDef || builtinDef;

    const tag = isBuiltin ? 'built-in' : 'custom';
    const theme = p?.theme || (name === 'default' ? config.theme : 'default');
    const labels = p?.style?.labels || 'compact';
    const meter = p?.style?.meter || 'bar';
    const widgetCount = countEnabledWidgets(p);
    const description = p?.description || builtinDef?.description;

    const summary = `${theme} · ${labels}/${meter} · ${widgetCount} ${widgetCount === 1 ? 'widget' : 'widgets'}`;
    const subtitle = description ? `${description} │ ${summary}` : summary;

    return {
      id: name,
      title: `${name.padEnd(18)} [${tag}]`,
      subtitle,
      active: (config.activePreset || 'default') === name
    };
  });

  return (
    <SelectionList
      title="Statusline Presets"
      items={items}
      selectedIndex={selectedIndex}
      windowSize={windowSize}
      width={width}
    />
  );
};
