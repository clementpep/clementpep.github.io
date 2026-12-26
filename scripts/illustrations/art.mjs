/** Small, self-contained product illustrations for the project reader.
 * Drawings are generated at build time. They never query production services.
 * Coordinates are in the same 720 × 300 viewBox, with no external SVG loads.
 */
import { readFileSync } from 'node:fs';

const files = new URL('./marks/', import.meta.url);
const existing = new URL('../../public/logos/', import.meta.url);
const branded = new Set(['servicenow', 'teams', 'copilot-studio']);
const inks = {
  kubernetes: '#588fff',
  python: '#77b9f4',
  dataiku: '#2ab1ac',
  gradio: '#f97316',
  mistralai: '#fa520f',
  modelcontextprotocol: '#f9f0e2',
};
// Copy is selected at generation time. The diagrams ship without a runtime.
export const captions = (lang) => (en, es, fr) => {
  if (lang === 'fr') return fr;
  return lang === 'es' ? es : en;
};
export const brass = '#efb780',
  ivory = '#fff0d9',
  teal = '#8edace',
  slate = '#a4bcc3';
export const many = (n, fn) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('');
export const group = (x, y, art, extra = '') =>
  `<g transform="translate(${x} ${y}) ${extra}">${art}</g>`;
export const line = (d, stroke = brass, width = 1, opacity = 1, attrs = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" stroke-linejoin="round" stroke-linecap="round" ${attrs}/>`;
export const shape = (d, fill, stroke = 'none', weight = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}" stroke-linejoin="round"/>`;
export const box = (x, y, w, h, r, fill, stroke = 'none', extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" ${extra}/>`;
export const dot = (x, y, r, fill = brass, stroke = 'none', extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" ${extra}/>`;
export const label = (
  x,
  y,
  text,
  size = 18,
  color = ivory,
  anchor = 'middle',
  extra = '',
) =>
  `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="500" fill="${color}" text-anchor="${anchor}" ${extra}>${text}</text>`;
export const key = (x, y, s, tone = brass, anchor = 'start') =>
  label(x, y, s.toUpperCase(), 16, tone, anchor, 'letter-spacing="1.8"');
export function mark(name, x, y, width = 48, height = width) {
  const file =
    name === 'huggingface' || name === 'copilot-studio' || name in inks
      ? name + '.svg'
      : name + '.png';
  const src = name in inks || branded.has(name) ? files : existing;
  let bytes = readFileSync(new URL(file, src));
  if (name in inks)
    bytes = Buffer.from(
      bytes.toString().replace('<svg ', `<svg fill="${inks[name]}" `),
    );
  // The original azure-sql.png is actually a lossless WebP.
  const mime = file.endsWith('.svg')
    ? 'svg+xml'
    : bytes.toString('ascii', 8, 12) === 'WEBP'
      ? 'webp'
      : 'png';
  return `<image x="${x - width / 2}" y="${y - height / 2}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet" href="data:image/${mime};base64,${bytes.toString('base64')}"/>`;
}
export function trace(d, color = brass) {
  return (
    line(d, color, 11, 0.05) +
    line(d, color, 4, 0.13) +
    line(d, color, 1.4, 0.86)
  );
}
export function light(x, y, color = brass, r = 3) {
  return (
    dot(x, y, r * 3.4, color, 'none', 'opacity=".09"') +
    dot(x, y, r * 1.65, color, 'none', 'opacity=".24"') +
    dot(x, y, r, '#fff6dc', color)
  );
}
export function glass(x, y, w, h, r = 10) {
  return (
    box(x + 2, y + 5, w, h, r, '#030709', 'none', 'opacity=".55"') +
    box(x, y, w, h, r, 'url(#glass)', '#53636b') +
    line(`M${x + r} ${y}h${w * 0.42}`, '#d7e5df', 1, 0.6)
  );
}
export function chip(x, y, name, size = 70) {
  const a = size / 2;
  return group(
    x,
    y,
    glass(-a, -a, size, size, size * 0.24) + mark(name, 0, 0, size * 0.64),
  );
}
export function check(x, y, r = 12) {
  return group(
    x,
    y,
    dot(0, 0, r, '#183937', teal) +
      line(
        `M${-r * 0.48} 0l${r * 0.32} ${r * 0.33} ${r * 0.66} ${-r * 0.7}`,
        teal,
        2.4,
      ),
  );
}
// Isometric extrusions. The illuminated rim, bevel, and visible sides have
// different reflectance. The same geometry is reused across the drawings.
export function slab(x, y, w, h = 16, tint = 'sea', ratio = 0.43) {
  const a = w / 2,
    b = a * ratio;
  const edge =
    tint === 'gold' ? '#ffcd93' : tint === 'ice' ? '#92bcdf' : '#8bd6d3';
  return group(
    x,
    y,
    shape(
      `M${-a} 0L0 ${b}l0 ${h}L${-a} ${h}Z`,
      `url(#${tint}Side)`,
      edge,
      0.65,
    ) +
      shape(`M0 ${b}L${a} 0v${h}L0 ${b + h}Z`, '#0b161f', edge, 0.65) +
      shape(`M0 ${-b}L${a} 0L0 ${b}L${-a} 0Z`, `url(#${tint})`, edge, 1.3) +
      line(`M${-a} 3L0 ${b + 3}L${a} 3`, edge, 1, 0.65) +
      line(`M0 ${b}v${h}`, '#fcfff5', 1, 0.8),
  );
}
export function port(x, y, c = brass) {
  return dot(x, y, 7, '#102027', c) + dot(x, y, 2.7, c);
}
export function track(x1, x2, y, c = brass) {
  return (
    trace(`M${x1} ${y}H${x2}`, c) + line(`M${x2 - 8} ${y - 5}l8 5-8 5`, c, 2)
  );
}
const gradients = {
  glass: ['#2d424a', '#13232c', '#0a151d'],
  sea: ['#497880', '#204452', '#122a35'],
  seaSide: ['#102029', '#284752', '#132629'],
  ice: ['#498ac1', '#1c4772', '#16283d'],
  iceSide: ['#142a3b', '#1c384c', '#102535'],
  gold: ['#ffc488', '#a45a39', '#523625'],
  goldSide: ['#6d4029', '#3a2a25', '#7e4c2b'],
  paper: ['#fff4d8', '#edd8b7', '#cba888'],
};
const defs = Object.entries(gradients)
  .map(
    ([id, colors]) =>
      `<linearGradient id="${id}" x2="95%" y2="95%">${colors.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('')}</linearGradient>`,
  )
  .join('');
export function plate(content, tone = '#23434a') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="600" viewBox="0 0 720 300">
 <defs>${defs}
 <radialGradient id="wash" r=".72" cy=".35"><stop stop-color="${tone}"/><stop offset="1" stop-color="#0b1318"/></radialGradient>
 <radialGradient id="lit"><stop stop-color="#ffb778" stop-opacity=".5"/><stop offset="1" stop-color="#ed9551" stop-opacity="0"/></radialGradient>
 <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1" fill="#c4e4dd" opacity=".18"/></pattern>
 </defs>
 ${box(0, 0, 720, 300, 0, 'url(#wash)')}${box(0, 0, 720, 300, 0, 'url(#grid)')}
 ${content}
 </svg>`;
}
