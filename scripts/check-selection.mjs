/** Validate what Vite actually ships, including unlinked files in public/. */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { deliveries, hackathon, platform } from '../src/data/briefs.ts';

const dist = new URL('../dist/', import.meta.url);
const html = await readFile(new URL('index.html', dist), 'utf8');
const read = async (dir) => (await readdir(new URL(dir + '/', dist))).sort();
const cases = [...deliveries, ...platform, ...hackathon].map(({ key }) => key);
assert.deepEqual(
  [...html.matchAll(/data-case="([^"]+)"/g)].map((m) => m[1]),
  cases,
);
const screenshots = ['query.png', 'sentinel.png'];
const drawings = cases
  .map((key) => key + '.svg')
  .filter((file) => !screenshots.includes(file.replace('.svg', '.png')))
  .sort();
assert.deepEqual(await read('screens'), screenshots);
assert.deepEqual(await read('studies'), drawings);
const links = [
  ...html.matchAll(/href="(https:\/\/github\.com\/clementpep\/[^"]*)"/g),
];
assert.equal(links.length, hackathon.length);
for (const [, url] of links)
  assert.match(
    url,
    /^https:\/\/github\.com\/clementpep\/sentinelone-hf-hackathon([/#]|$)/,
  );
const denied =
  /yeu-bar-fishing|yeu-(?:plot|gauge|guide)|amap-app|clementpep\/litellm|\b(?:game|games|fishing)\b|\d{4}-\d{2}-\d{2}|776k|776,000|170 sales|80,000|6,000 consultants|270\+|98% less/i;
for (const file of [
  'index.html',
  ...(await read('assets'))
    .filter((n) => n.endsWith('.js'))
    .map((n) => 'assets/' + n),
]) {
  const found = denied.exec(await readFile(new URL(file, dist), 'utf8'));
  if (found)
    throw Error(
      'Unexpected public content in ' + file + ' at offset ' + found.index,
    );
}
for (const name of drawings) {
  const svg = await readFile(new URL('studies/' + name, dist), 'utf8');
  const copy = [...svg.matchAll(/<(?:text|desc|title)\b[^>]*>([^<]*)</g)]
    .map((m) => m[1])
    .join(' ');
  assert.doesNotMatch(copy, /\d|%|€/, name);
  assert.doesNotMatch(svg, /<script\b|\bhref="(?:https?:|\/)/, name);
}
console.log(
  'Public selection verified. Professional work and SentinelOne only. No daily records or per-case metrics.',
);
