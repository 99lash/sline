import type { ThemeDefinition } from '../types/theme.js';
import { BUILTIN_THEMES, THEME_ANTIGRAVITY_NEON } from './definitions.js';

export * from './definitions.js';
export * from './grading.js';
export * from './separators.js';

export class ThemeRegistry {
  private themes: Map<string, ThemeDefinition> = new Map();

  constructor() {
    this.registerDefaults();
  }

  public register(theme: ThemeDefinition): void {
    this.themes.set(theme.name, theme);
  }

  public unregister(name: string): boolean {
    return this.themes.delete(name);
  }

  public get(name: string): ThemeDefinition | undefined {
    return this.themes.get(name);
  }

  public has(name: string): boolean {
    return this.themes.has(name);
  }

  public getOrDefault(name?: string): ThemeDefinition {
    if (name && this.themes.has(name)) {
      return this.themes.get(name)!;
    }
    return THEME_ANTIGRAVITY_NEON;
  }

  public getAll(): ThemeDefinition[] {
    return Array.from(this.themes.values());
  }

  private registerDefaults(): void {
    for (const theme of Object.values(BUILTIN_THEMES)) {
      this.register(theme);
    }
  }
}

export const defaultThemeRegistry = new ThemeRegistry();
