import { mkdir, writeFile, rm } from 'node:fs/promises';
import { systems } from './platform.mjs';
import { studies } from './studies.mjs';

export async function makeStudies() {
  const root = new URL('../../public/studies/', import.meta.url);
  for (const lang of ['en', 'es', 'fr']) {
    const dir = lang === 'en' ? root : new URL(lang + '/', root);
    await mkdir(dir, { recursive: true });
    // Retire outdated generated assets also on existing working copies.
    for (const id of ['crm', 'governance', 'agents', 'paved-road', 'gateway']) {
      await rm(new URL(id + '.svg', dir), { force: true });
    }
    for (const [id, draw] of Object.entries({ ...systems, ...studies })) {
      await writeFile(new URL(id + '.svg', dir), draw(lang) + '\n');
    }
  }
}
