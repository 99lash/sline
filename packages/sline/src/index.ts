/**
 * sline - CLI, TUI, Adapters & Standalone Fast Hook Runtime
 */

import { runCli } from './cli/index.js';

export * from './hook/index.js';
export * from './adapters/index.js';
export * from './cli/index.js';
export * from './tui/index.js';

// Auto-run CLI if this file is the execution entrypoint
if (process.argv[1]) {
  try {
    const executedFile = process.argv[1];
    const isBinEntry = executedFile.endsWith('/bin/sline.js') || executedFile.endsWith('\\bin\\sline.js') || executedFile.endsWith('sline');
    const isDirectEntry = import.meta.url === `file://${executedFile}`;

    if (isBinEntry || isDirectEntry) {
      runCli().catch((err) => {
        console.error(err);
        process.exit(1);
      });
    }
  } catch {
    // Ignore URL resolution errors
  }
}
