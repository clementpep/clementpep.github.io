/** Bundle a self-contained offline review from the same WebGL source as the site. */
import { build } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
const out = process.argv[2];
if (!out) throw Error('Provide an unused path for the HTML study.');
const results = await build({
  configFile: false,
  build: {
    target: 'es2022',
    write: false,
    lib: { entry: 'src/core/studio.ts', formats: ['iife'], name: 'CoreStudy' },
  },
});
const files = [results].flat().flatMap((bundle) => bundle.output);
if (files.length !== 1 || files[0].type !== 'chunk')
  throw Error('The review must be self-contained.');
const html = await readFile('studio.html', 'utf8');
const notice = await readFile('node_modules/three/LICENSE', 'utf8');
const script = files[0].code.replace(/<\/script/gi, '<\\/script');
const entry = '<script type="module" src="/src/core/studio.ts"></script>';
if (!html.includes(entry)) throw Error('Missing study entry point.');
await writeFile(
  out,
  html.replace(
    entry,
    () => '<!-- Three.js\n' + notice + '-->\n<script>' + script + '</script>',
  ),
  { flag: 'wx' },
);
