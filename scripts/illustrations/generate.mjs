import { mkdir, writeFile } from 'node:fs/promises';
import { systems } from './platform.mjs';
import { studies } from './studies.mjs';

export async function makeStudies() {
  const dir = new URL('../../public/studies/', import.meta.url);
  await mkdir(dir, { recursive: true });
  for (const [id, draw] of Object.entries({ ...systems, ...studies })) {
    await writeFile(new URL(id + '.svg', dir), draw() + '\n');
  }
}
