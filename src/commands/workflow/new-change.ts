import { XIRANG_DIR_NAME } from '../../core/config.js';
/**
 * New Change Command
 *
 * Creates a new change directory with an optional description.
 */

import path from 'path';
import { createChange } from '../../utils/change-utils.js';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface NewChangeOptions {
  description?: string;
}

// -----------------------------------------------------------------------------
// Command Implementation
// -----------------------------------------------------------------------------

export async function newChangeCommand(name: string | undefined, options: NewChangeOptions): Promise<void> {
  if (!name) {
    throw new Error('Missing required argument <name>');
  }

  const projectRoot = process.cwd();
  await createChange(projectRoot, name);
  if (options.description) {
    const { promises: fs } = await import('fs');
    await fs.writeFile(path.join(projectRoot, XIRANG_DIR_NAME, 'changes', name, 'README.md'), `# ${name}\n\n${options.description}\n`, 'utf-8');
  }
}
