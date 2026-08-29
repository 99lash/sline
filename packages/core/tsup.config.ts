import { defineConfig } from 'tsup';

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/config/index.ts',
    'src/widgets/index.ts',
    'src/themes/index.ts',
    'src/formatters/index.ts',
    'src/i18n/index.ts',
    'src/types/index.ts'
  ],
  format: ['esm'],
  dts: true,
  clean: true,
  splitting: false,
  sourcemap: true,
  treeshake: true,
  target: 'node18'
});
