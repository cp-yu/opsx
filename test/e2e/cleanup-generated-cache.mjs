import { readdir, rm } from 'node:fs/promises'
import path from 'node:path'

const FIXTURE_XIRANG_ROOT = path.join(import.meta.dirname, '../fixtures/contract-browser/.xirang')

export default async function cleanupGeneratedCache() {
  const entries = await readdir(FIXTURE_XIRANG_ROOT)
  await Promise.all(entries
    .filter(name => name === '.cache-likec4'
      || name.startsWith('.cache-likec4-staging-')
      || name.startsWith('.cache-likec4-backup-'))
    .map(name => rm(path.join(FIXTURE_XIRANG_ROOT, name), { recursive: true, force: true })))
}

if (import.meta.main) await cleanupGeneratedCache()
