/**
 * Writes index.html from src/index.template.html plus the rendered body.
 *
 * Runs under Node's native TypeScript stripping, so the content modules are
 * imported directly rather than duplicated. Regenerate with `npm run prerender`;
 * `dev` and `build` both do it for you.
 */

import { readFile, writeFile } from 'node:fs/promises';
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

const title = `${meta.name} — ${meta.role}, ${meta.company}`;

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: meta.name,
  jobTitle: meta.role,
  description: meta.description,
  url: 'https://clementpep.github.io/',
  email: `mailto:${meta.email}`,
  worksFor: { '@type': 'Organization', name: meta.company },
  sameAs: [meta.linkedin, meta.github],
  knowsAbout: [
    'Enterprise AI platforms',
    'Agentic systems',
    'Model Context Protocol',
    'Azure landing zones',
    'AI governance',
  ],
};

const template = await readFile(
  resolve(root, 'src/index.template.html'),
  'utf8',
);

const html = template
  .replaceAll('__TITLE__', title)
  .replaceAll('__DESCRIPTION__', meta.description)
  .replace('__JSONLD__', JSON.stringify(jsonLd, null, 2))
  .replace('__BODY__', renderBody());

await writeFile(resolve(root, 'index.html'), html, 'utf8');

console.log(
  `prerender: index.html written (${(html.length / 1024).toFixed(1)} kB)`,
);
