import { defineConfig } from 'tsup';

export default defineConfig([
  // 1. Core library and hook exports (with DTS)
  {
    entry: {
      index: 'src/index.ts',
      'hook/index': 'src/hook/index.ts'
    },
    format: ['esm'],
    dts: {
      resolve: ['@sline/core'],
      compilerOptions: {
        rootDir: '..',
        paths: {
          '@sline/core': ['../core/src/index.ts']
        }
      }
    },
    noExternal: ['@sline/core'],
    clean: true,
    sourcemap: true,
    target: 'node18'
  },
  // 2. Standalone Fast Hook Runtime (Zero external runtime dependencies)
  {
    entry: {
      'sline-render': 'src/hook/render.ts'
    },
    format: ['esm'],
    outExtension: () => ({ js: '.mjs' }),
    noExternal: ['@sline/core'],
    sourcemap: false,
    treeshake: true,
    target: 'node18'
  },
  // 3. Standalone Detached Background Quota Scraper
  {
    entry: {
      'fetch-local-quota': 'src/hook/scraper.ts'
    },
    format: ['esm'],
    outExtension: () => ({ js: '.mjs' }),
    noExternal: ['@sline/core'],
    sourcemap: false,
    treeshake: true,
    target: 'node18'
  }
]);
