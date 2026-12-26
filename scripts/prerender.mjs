/**
 * Writes one static page per language from src/index.template.html plus the rendered body.
 *
 * Runs under Node's native TypeScript stripping, so the content modules are
 * imported directly rather than duplicated. Regenerate with `npm run prerender`;
 * `dev` and `build` both do it for you.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import { makeStudies } from './illustrations/generate.mjs';
await makeStudies();

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const { renderBody } = await import(
  new URL('../src/sections/render.ts', import.meta.url).href
);
const { meta } = await import(
  new URL('../src/data/content.ts', import.meta.url).href
);

const template = await readFile(
  resolve(root, 'src/index.template.html'),
  'utf8',
);
const { languages, locales } = await import('../src/data/locales.ts');
for (const lang of languages) {
  const { path, role, description } = locales[lang];
  const title = meta.name + ' — ' + role + ', ' + meta.company;
  const url = 'https://clementpep.github.io' + path;
  const folder = resolve(root, '.' + path);
  await mkdir(folder, { recursive: true });
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: meta.name,
    jobTitle: role,
    description,
    url,
    email: 'mailto:' + meta.email,
    worksFor: { '@type': 'Organization', name: meta.company },
    sameAs: [meta.linkedin, meta.github],
  };
  const html = template
    .replaceAll('__LANG__', lang)
    .replaceAll('__CANONICAL__', url)
    .replaceAll('__TITLE__', title)
    .replaceAll('__DESCRIPTION__', description)
    .replace('__JSONLD__', JSON.stringify(jsonLd, null, 2))
    .replace('__BODY__', () => renderBody(lang));
  await writeFile(resolve(folder, 'index.html'), html, 'utf8');
  console.log('Prerender', lang, Math.round(html.length / 1024), 'kB');
}
