import React, { useState } from 'react';
import { Box, Text, useInput, useApp, useStdout } from 'ink';
import { loadConfig, saveConfig, applyPreset, getAvailableLocales } from '@sline/core';
import { deployHookFiles, syncAntigravitySettings, registerTrustedHook } from '../../adapters/index.js';

export interface OnboardingWizardProps {
  onComplete?: () => void;
  columns?: number;
}

type WizardStep = 'welcome' | 'language' | 'preset' | 'theme' | 'deploy' | 'complete';

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({ onComplete, columns }) => {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const effectiveCols = columns ?? stdout?.columns ?? 80;
  const containerWidth = Math.min(70, Math.max(36, effectiveCols - 4));
  const [step, setStep] = useState<WizardStep>('welcome');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [selectedLang, setSelectedLang] = useState<string>('en');
  const [selectedPreset, setSelectedPreset] = useState<string>('default');
  const [selectedTheme, setSelectedTheme] = useState<string>('antigravity-neon');

  const locales = getAvailableLocales();
  const presets = ['default', 'minimal', 'power-user', 'quota-tracker'];
  const themeKeys = ['antigravity-neon', 'catppuccin-mocha', 'tokyo-night', 'nord', 'minimal'];

  useInput((input, key) => {
    if (key.escape || (key.ctrl && input === 'c')) {
      exit();
      return;
    }

    if (step === 'welcome') {
      if (key.return || input === ' ') {
        setStep('language');
        setSelectedIndex(0);
      }
    } else if (step === 'language') {
      if (key.upArrow) {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : locales.length - 1));
      } else if (key.downArrow) {
        setSelectedIndex(prev => (prev < locales.length - 1 ? prev + 1 : 0));
      } else if (key.return) {
        setSelectedLang(locales[selectedIndex] || 'en');
        setStep('preset');
        setSelectedIndex(0);
      }
    } else if (step === 'preset') {
      if (key.upArrow) {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : presets.length - 1));
      } else if (key.downArrow) {
        setSelectedIndex(prev => (prev < presets.length - 1 ? prev + 1 : 0));
      } else if (key.return) {
        setSelectedPreset(presets[selectedIndex] || 'default');
        setStep('theme');
        setSelectedIndex(0);
      }
    } else if (step === 'theme') {
      if (key.upArrow) {
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : themeKeys.length - 1));
      } else if (key.downArrow) {
        setSelectedIndex(prev => (prev < themeKeys.length - 1 ? prev + 1 : 0));
      } else if (key.return) {
        const theme = themeKeys[selectedIndex] || 'antigravity-neon';
        setSelectedTheme(theme);
        setStep('deploy');

        // Execute configuration & deployment
        let cfg = loadConfig();
        cfg.language = selectedLang as any;
        if (cfg.presets[selectedPreset]) {
          cfg = applyPreset(cfg, selectedPreset);
        }
        cfg.theme = theme;
        saveConfig(cfg);

        const { renderHookPath } = deployHookFiles();
        syncAntigravitySettings({ config: cfg, hookPath: renderHookPath });
        registerTrustedHook({ hookPath: renderHookPath });

        setTimeout(() => {
          setStep('complete');
        }, 600);
      }
    } else if (step === 'complete') {
      if (key.return || input === ' ' || input === 'q') {
        if (onComplete) onComplete();
        else exit();
      }
    }
  });

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="#57caff"
      paddingX={2}
      paddingY={1}
      width={containerWidth}
    >
      <Box marginBottom={1}>
        <Text bold color="#57caff">
          🌌 sline Setup Wizard
        </Text>
      </Box>

      {step === 'welcome' && (
        <Box flexDirection="column">
          <Text bold color="#5cdb6d">
            Welcome to sline!
          </Text>
          <Text color="gray">
            The next-generation modular statusline & quota manager for Antigravity CLI.
          </Text>
          <Box marginTop={1}>
            <Text color="#ffd427">Press [Enter] to start setup...</Text>
          </Box>
        </Box>
      )}

      {step === 'language' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 1/3: Choose your language:
          </Text>
          <Box flexDirection="column" marginY={1}>
            {locales.map((loc, idx) => (
              <Text key={loc} color={idx === selectedIndex ? '#57caff' : 'gray'} bold={idx === selectedIndex}>
                {idx === selectedIndex ? '❯ ' : '  '}
                {loc}
              </Text>
            ))}
          </Box>
          <Text color="gray">[↑/↓] Navigate  [Enter] Select</Text>
        </Box>
      )}

      {step === 'preset' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 2/3: Choose a starter preset:
          </Text>
          <Box flexDirection="column" marginY={1}>
            {presets.map((p, idx) => (
              <Text key={p} color={idx === selectedIndex ? '#57caff' : 'gray'} bold={idx === selectedIndex}>
                {idx === selectedIndex ? '❯ ' : '  '}
                {p}
              </Text>
            ))}
          </Box>
          <Text color="gray">[↑/↓] Navigate  [Enter] Select</Text>
        </Box>
      )}

      {step === 'theme' && (
        <Box flexDirection="column">
          <Text bold color="white">
            Step 3/3: Choose your color theme:
          </Text>
          <Box flexDirection="column" marginY={1}>
            {themeKeys.map((th, idx) => (
              <Text key={th} color={idx === selectedIndex ? '#57caff' : 'gray'} bold={idx === selectedIndex}>
                {idx === selectedIndex ? '❯ ' : '  '}
                {th}
              </Text>
            ))}
          </Box>
          <Text color="gray">[↑/↓] Navigate  [Enter] Deploy</Text>
        </Box>
      )}

      {step === 'deploy' && (
        <Box flexDirection="column">
          <Text color="#ffd427">Deploying standalone fast hook & syncing 3-tier settings...</Text>
        </Box>
      )}

      {step === 'complete' && (
        <Box flexDirection="column">
          <Text bold color="#5cdb6d">
            ✓ Setup Complete!
          </Text>
          <Text color="gray">
            Language: {selectedLang} | Preset: {selectedPreset} | Theme: {selectedTheme}
          </Text>
          <Box marginTop={1}>
            <Text color="#57caff">Press [Enter] to enter Dashboard.</Text>
          </Box>
        </Box>
      )}
    </Box>
  );
};
