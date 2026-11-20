import { promises as fs } from 'fs';
import path from 'path';
import { XIRANG_DIR_NAME } from '../core/config.js';
import type { ModelElement } from '../core/model/types.js';
import { modelRoot } from '../core/model/paths.js';
import { parseSemanticModel, type ParsedModel } from '../core/model/parser.js';

export async function getActiveChangeIds(root: string = process.cwd()): Promise<string[]> {
  const changesPath = path.join(root, XIRANG_DIR_NAME, 'changes');
  try {
    const entries = await fs.readdir(changesPath, { withFileTypes: true });
    const result: string[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'archive') continue;
      const proposalPath = path.join(changesPath, entry.name, 'proposal.md');
      try {
        await fs.access(proposalPath);
        result.push(entry.name);
      } catch {
        // skip directories without proposal.md
      }
    }
    return result.sort();
  } catch {
    return [];
  }
}

/** A Contract is not an independent object: its identity is the Element that carries it. */
export async function getContractElementIds(root: string = process.cwd()): Promise<string[]> {
  return selectContractIds(await parseSemanticModel(modelRoot(root)), element => element.sections.length > 0);
}

export function validationContractElementIds(parsed: ParsedModel): string[] {
  return [...new Set(selectContractIds(parsed, element => parsed.contractElementIds.has(element.declaration.identity)))];
}

function selectContractIds({ model }: ParsedModel, hasContract: (element: ModelElement) => boolean): string[] {
  const businessKinds = new Set(model.elementKinds
    .filter(kind => kind.contractFormat === 'business-specification').map(kind => kind.identity));
  return model.elements.filter(element => hasContract(element) || businessKinds.has(element.declaration.kind))
    .map(element => element.declaration.identity).sort();
}
