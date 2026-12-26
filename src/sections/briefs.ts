import { platform, deliveries, hackathon, type Brief } from '../data/briefs.ts';
import { work, timeline, projects, type State } from '../data/content.ts';

const escape = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const state: Record<State, string> = {
  shipped: 'In production',
  'in build': 'In development',
  'in design': 'In design',
  postponed: 'Rollout on hold',
};
const expand =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>';
const external =
  '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1 11 11 1M2 1h9v9"/></svg>';
const two = (n: number) => String(n).padStart(2, '0');
type View = (typeof hackathon)[number];
function figure(b: Brief | View) {
  const shot = b.key === 'sentinel' || b.key === 'query';
  const src = shot ? `/screens/${b.key}.png` : `/studies/${b.key}.svg`;
  const type = shot
    ? 'Gradio · Local demo'
    : ['slides', 'translation'].includes(b.key)
      ? 'Illustration'
      : 'System diagram';
  const size = shot ? [1392, b.key === 'query' ? 755 : 633] : [720, 300];
  return `<figure class="evidence" data-source="${type}">
    <img loading="lazy" decoding="async" src="${src}" alt="${escape(b.alt)}" width="${size[0]}" height="${size[1]}">
    <button class="enlarge" aria-label="Enlarge visual for ${escape(b.title)}" type="button" aria-haspopup="dialog" hidden>${expand}</button>
  </figure>`;
}
const tags = (items: readonly string[]) =>
  `<p class="tech">${items.map(escape).join(' · ')}</p>`;
function entry(
  b: Brief | View,
  i: number,
  kind: 'card' | 'track' | 'repo',
  context: string,
  extra: string,
) {
  const element = kind === 'track' ? 'li' : 'article';
  return `<${element} class="${kind} feature" data-case="${b.key}" data-reveal>
    <div class="case-meta"><span class="folio" aria-hidden="true">${two(i + 1)} / ${two(kind === 'track' ? deliveries.length : kind === 'card' ? platform.length : hackathon.length)}</span>${context}</div>
    <h3>${escape(b.title)}</h3>
    <p class="result">${escape(b.result)}</p>
    ${figure(b)}
    ${extra}
  </${element}>`;
}
function heading(key: string, index: string, title: string) {
  return `<header class="section__head"><h2 class="eyebrow" id="${key}-title"><span class="eyebrow__index">${index}</span>${title}</h2></header>`;
}
export function renderWork() {
  const cards = platform
    .map((b, i) => {
      const source = work.find((row) => row.id === b.key);
      if (!source) throw Error('Missing work record for ' + b.key);
      return entry(
        b,
        i,
        'card',
        `<span class="badge badge--${source.state === 'shipped' ? 'ok' : 'wip'}">${state[source.state]}</span>`,
        `<details class="story"><summary>Implementation</summary><p>${escape(b.detail)}</p>${tags(source.stack)}</details>`,
      );
    })
    .join('');
  return `<section class="section cases" id="work" aria-labelledby="work-title"><div class="shell">
    ${heading('work', '02', 'Work at Snetor')}<div class="bento">${cards}</div></div></section>`;
}
export function renderTrack() {
  const records = timeline.filter((t) => t.org === 'wavestone');
  const rows = deliveries
    .map((b, i) => {
      const source = records[i]!;
      return entry(
        b,
        i,
        'track',
        `<span class="origin" data-org="Wavestone"><img class="track__org--wavestone" src="/logos/wavestone.svg" alt="Wavestone" height="20" loading="lazy">${source.year}</span>`,
        `<details class="story"><summary>Project details</summary><p>${escape(b.detail)}</p>${tags(source.stack)}</details>`,
      );
    })
    .join('');
  return `<section class="section cases" id="track-record" aria-labelledby="track-record-title"><div class="shell">
    ${heading('track-record', '01', 'Senior Consultant')}<ol class="tracks">${rows}</ol></div></section>`;
}
export function renderProjects() {
  const source = projects.find((p) => p.name === 'sentinelone-hf-hackathon');
  if (!source) throw Error('Missing hackathon submission');
  const rows = hackathon
    .map((b, i) =>
      entry(
        b,
        i,
        'repo',
        `<span class="demo"><img width="23" height="23" alt="Hugging Face" src="/logos/huggingface.svg">${b.caption}</span>`,
        `<div class="repository">${tags(b.stack)}<a href="${source.repo}${b.path}" aria-label="View ${escape(b.title)} on GitHub">${['GitHub', 'UI source', 'Readme'][i]} ${external}</a></div>`,
      ),
    )
    .join('');
  return `<section class="section cases" id="side-projects" aria-labelledby="side-projects-title"><div class="shell">
    ${heading('side-projects', '04', 'Agents hackathon')}<div class="repos">${rows}</div></div></section>`;
}
