import { watch } from 'node:fs';
import { mkdtemp, mkdir, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const root = await mkdtemp(join(tmpdir(), 'xirang-manifest-replace-'));
const candidate = join(root, 'workspace', 'candidate');
const build = join(candidate, 'build.md');
const manifest = join(root, 'manifest.json');
const staged = join(root, 'manifest.tmp');
let watcher;
try {
  await mkdir(candidate, { recursive: true });
  await writeFile(build, '# Build\n');
  await writeFile(manifest, '{"state":"old"}\n');
  await writeFile(staged, '{"state":"new"}\n');
  const events = [];
  watcher = watch(join(root, 'workspace'), { recursive: true }, (event, name) => events.push({ event, name }));
  watcher.on('error', error => events.push({ code: error.code, message: error.message }));
  await writeFile(build, '# Build V2\n');
  await delay(150);
  const reader = await open(manifest, 'r');
  let whileOpen;
  let afterClose;
  let pointedTo;
  try {
    try { await rename(staged, manifest); whileOpen = 'ok'; }
    catch (error) { whileOpen = { code: error.code, syscall: error.syscall }; }
    pointedTo = JSON.parse(await readFile(manifest, 'utf8')).state;
  } finally { await reader.close(); }
  if (whileOpen !== 'ok') {
    try { await rename(staged, manifest); afterClose = 'ok'; }
    catch (error) { afterClose = { code: error.code, syscall: error.syscall }; }
  }
  console.log(JSON.stringify({ platform: process.platform, node: process.version, events, whileOpen, pointedTo, afterClose, final: JSON.parse(await readFile(manifest, 'utf8')).state }));
} finally {
  watcher?.close();
  await rm(root, { recursive: true, force: true });
}
