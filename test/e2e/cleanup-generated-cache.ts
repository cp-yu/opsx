import { readdir, rm } from 'node:fs/promises'
import path from 'node:path'

const CACHE_DIR = '.cache-likec4'
// Staging/backup workspaces created by generateLikeC4Artifacts; their finally
// cleanup does not run when a test process is hard-killed (e.g. playwright
// timeout enforcement), so sweep leftovers from previous runs on every setup.
const LEFTOVER_PREFIXES = ['.cache-likec4-staging-', '.cache-likec4-backup-']
const FIXTURE_XIRANG_ROOT = path.join(process.cwd(), 'test', 'fixtures', 'contract-browser', '.xirang')
const REPO_XIRANG_ROOT = path.join(process.cwd(), '.xirang')

async function removePath(target: string): Promise<void> {
  await rm(target, { recursive: true, force: true }).catch(() => undefined)
}

async function sweepLeftovers(xirangRoot: string): Promise<void> {
  const entries = await readdir(xirangRoot).catch(() => [] as string[])
  await Promise.all(
    entries
      .filter(name => LEFTOVER_PREFIXES.some(prefix => name.startsWith(prefix)))
      .map(name => removePath(path.join(xirangRoot, name))),
  )
}

export default async function cleanupGeneratedCache(): Promise<void> {
  // The fixture cache is fully regenerated per e2e run; the repo root cache is
  // a legitimate published cache, so only transient leftovers are removed there.
  await removePath(path.join(FIXTURE_XIRANG_ROOT, CACHE_DIR))
  await Promise.all([sweepLeftovers(FIXTURE_XIRANG_ROOT), sweepLeftovers(REPO_XIRANG_ROOT)])
}
