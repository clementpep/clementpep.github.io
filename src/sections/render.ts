import { renderWork, renderTrack, renderProjects } from './briefs.ts';
import { perspectives } from '../data/briefs.ts';
import { activitySummary } from './aggregate.ts';
import { approach, credentials, meta } from '../data/content.ts';
import { useCases } from '../data/use-cases.ts';

// The full public selection is readable with scripting disabled.
const escape = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

interface SectionOptions {
  id: string;
  index: string;
  eyebrow: string;
  title: readonly [string, string];
  lede?: string;
  body: string;
}

function section({
  id,
  index,
  eyebrow,
  title,
  lede,
  body,
}: SectionOptions): string {
  return `<section class="section" id="${id}" aria-labelledby="${id}-title">
    <div class="shell">
      <header class="section__head" data-reveal>
        <p class="eyebrow"><span class="eyebrow__index">${index}</span>${escape(eyebrow)}</p>
        <h2 class="section__title" id="${id}-title">${escape(title[0])} <em>${escape(title[1])}</em></h2>
        ${lede ? `<p class="section__lede">${escape(lede)}</p>` : ''}
      </header>
      ${body}
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ hero -- */

const arrow = `<svg class="arrow" width="38" height="14" viewBox="0 0 38 14" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M0 7h36M29 1l7 6-7 6"/></svg>`;
const external = `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M1 11 11 1M2 1h9v9"/></svg>`;

const signature = `<svg class="signature" viewBox="0 0 42 46" width="42" height="46" fill="currentColor" aria-hidden="true">
  <path d="M30 4.5v9h-.8C28 6.8 23.8 4 17.7 4 9 4 6.1 12.2 6.1 19.7 6.1 29.5 10 35 17.8 35 23 35 28 31.7 30 25.7h.9L30 33.6c-3.1 1-7.5 2.7-12.5 2.7C8.7 36.3 2 29.2 2 19.9 2 10.4 8.8 2.7 17.5 2.7 24.7 2.7 28 6.4 29.3 4.5Z"/>
  <path fill-rule="evenodd" d="M13 11h15c7.6 0 12 3.3 12 8.5 0 6-5.3 9.5-12.6 9.5H22v10c0 3 1 3.4 6 3.6v.9H13v-.9c4.9-.2 5.5-.6 5.5-3.6V15.7c0-3.2-.6-3.6-5.5-3.8Zm9 1.2v15.6h5.3c5.8 0 8.7-3.1 8.7-8.3 0-5-3.6-7.3-8-7.3Z"/>
</svg>`;

function renderHero(): string {
  const stats = [
    ['2k+', 'pull requests merged across the platform'],
    ['250+', 'cloud resources managed as code'],
  ]
    .map(
      ([value, label]) =>
        `<div class="figure"><dt>${label}</dt><dd>${value}</dd></div>`,
    )
    .join('');
  return `<header class="hero" id="top">
    <div class="shell">
      <div class="intro">
        <p class="hero__eyebrow">${escape(meta.role)} · ${escape(meta.company)}<span>${escape(meta.location)}</span></p>
        <h1 class="hero__title">Clément <em>Peponnet</em></h1>
        <p class="hero__about">I lead AI strategy at Snetor and build the systems behind product search and sales reporting.</p>
        <div class="hero__cta"><a class="focus-link" href="#work">The work ${arrow}</a><a class="quiet-link" href="#activity">See the activity</a></div>
        <div class="intro__foot">
          <div class="social">
            <a href="${meta.linkedin}" rel="me">LinkedIn ${external}</a>
            <a href="${meta.github}" rel="me">GitHub ${external}</a>
          </div>
        </div>
      </div>
      <dl class="hero__figures">${stats}</dl><p class="snapshot">Snetor platform · November 2026</p>
    </div>
  </header>`;
}

function renderActivity() {
  return section({
    id: 'activity',
    index: '05',
    eyebrow: 'Activity',
    title: ['GitHub', 'contributions'],
    body: activitySummary(),
  });
}

// Each mark is a sample of the overall density, never a project, owner
// or effort estimate. Only broad intensity bands reach the browser.
function renderUseCaseMap(): string {
  const cells = Array.from({ length: 33 * 13 }, (_, i) => {
    const x = (i % 33) / 32,
      y = Math.floor(i / 33) / 12;
    const weight = useCases.reduce(
      (sum, [u, v]) => sum + Math.exp(-((x - u) ** 2 + (y - v) ** 2) / 0.045),
      0,
    );
    return { x, y, weight };
  });
  const peak = Math.max(...cells.map((c) => c.weight));
  const dots = cells
    .map(({ x, y, weight }) => {
      const band = Math.round((weight / peak) * 6);
      return `<circle cx="${34 + x * 544}" cy="${222 - y * 204}" r="${1 + band * 0.95}" fill="${['#283137', '#493c36', '#745441', '#a27049', '#d8945d', '#ffbf80', '#ffe2b7'][band]}"/>`;
    })
    .join('');
  return `<figure class="density">
    <svg viewBox="0 0 600 270" role="img" aria-labelledby="density-desc">
      <title id="density-desc">The largest concentration of use cases combines higher business value with lower delivery complexity.</title>
      ${dots}
      <text x="0" y="0" transform="translate(14 224) rotate(-90)">Business value ↑</text>
      <text x="580" y="258" text-anchor="end">Delivery complexity →</text>
    </svg>
    <figcaption>Brighter areas group more use cases.</figcaption>
  </figure>`;
}

function renderApproach(): string {
  const outcomes = [
    ['Individual coaching', 'Employees learn to use AI on their own tasks.'],
    ['Team-built tools', 'Freight teams can compare rates in one place.'],
    [
      'Product search',
      'Teams can search technical documents across the group.',
    ],
  ];
  const levers = outcomes
    .map(
      ([name, result], i) => `
    <article class="lever">
      <p class="lever__index" aria-hidden="true">0${i + 1}</p>
      <h3 class="lever__name">${name}</h3>
      <p class="lever__figure">${result}</p>
    </article>`,
    )
    .join('');
  const rounded = (n: number) => Math.floor(n / 10) * 10 + '+';
  return section({
    id: 'approach',
    index: '03',
    eyebrow: 'Approach',
    title: [
      rounded(approach.counters[0].value) + ' sessions,',
      rounded(useCases.length) + ' use cases',
    ],
    lede: 'We weighed business value against delivery effort to decide where to start.',
    body: `${renderUseCaseMap()}<div class="levers">${levers}</div>`,
  });
}

function renderNotes(): string {
  const items = perspectives
    .map(
      (n) => `
    <details class="note" data-reveal>
      <summary><span class="note__title">${escape(n.title)}</span><span class="note__standfirst">${escape(n.lead)}</span></summary>
      <div class="note__body"><p>${escape(n.body)}</p></div>
    </details>`,
    )
    .join('');
  return section({
    id: 'notes',
    index: '06',
    eyebrow: 'Field notes',
    title: ['Three', 'decisions'],
    body: `<div class="notes">${items}</div>`,
  });
}

/* --------------------------------------------------------------- contact -- */

/** Marks for issuers and schools, by the name used in content.ts. */
const ISSUER_LOGO: Record<string, string> = {
  Microsoft: 'microsoft.png',
  'Hugging Face': 'huggingface.svg',
  'Arts et Métiers ParisTech': 'arts-et-metiers.svg',
  'ÉTS Montréal': 'ets.png',
};

function renderContact(): string {
  const certs = credentials.certifications
    .map(
      (c) =>
        `<li>${ISSUER_LOGO[c.issuer] ? `<img src="/logos/${ISSUER_LOGO[c.issuer]}" alt="" width="28" height="28" loading="lazy" />` : '<span class="cred__blank"></span>'}<span>${escape(c.name)}</span><span class="muted">${escape(c.issuer)} · ${c.year}</span></li>`,
    )
    .join('');
  const education = credentials.education
    .map(
      (e) =>
        `<li>${ISSUER_LOGO[e.school] ? `<img src="/logos/${ISSUER_LOGO[e.school]}" alt="" width="28" height="28" loading="lazy" />` : '<span class="cred__blank"></span>'}<span>${escape(e.school)} — ${escape(e.degree)}</span><span class="muted">${e.year}</span></li>`,
    )
    .join('');

  return section({
    id: 'contact',
    index: '07',
    eyebrow: 'Contact',
    title: ['Let’s', 'talk.'],
    lede: 'Get in touch about enterprise AI, infrastructure or governance.',
    body: `
      <div class="contact">
        <div class="contact__links" data-reveal>
          <a class="focus-link" href="mailto:${meta.email}">${escape(meta.email)} ${external}</a>
          <a class="quiet-link" href="${meta.linkedin}" rel="me">LinkedIn ${external}</a>
          <a class="quiet-link" href="${meta.github}" rel="me">GitHub ${external}</a>
        </div>
        <details class="story credentials"><summary>Credentials</summary><div class="creds">
          <div><h3>Certifications</h3><ul>${certs}</ul></div>
          <div><h3>Education</h3><ul>${education}</ul></div>
        </div></details>
        <p class="muted contact__hint">Print this page for my CV.</p>
      </div>`,
  });
}

/* ------------------------------------------------------------------ shell -- */

function renderTopbar(): string {
  const links = [
    ['track-record', 'Timeline'],
    ['work', 'Work'],
    ['approach', 'Approach'],
    ['side-projects', 'Hackathon'],
    ['activity', 'Activity'],
    ['notes', 'Notes'],
    ['contact', 'Contact'],
  ]
    .map(([id, label]) => `<a href="#${id}">${label}</a>`)
    .join('');

  return `<div class="progress" aria-hidden="true"></div>
  <div class="topbar" data-visible="false">
    <a class="topbar__name" href="#top">${signature}${escape(meta.name)}</a>
    <nav class="topbar__nav" id="sections" aria-label="Sections">${links}</nav>
    <button id="motion" hidden>Pause</button>
    <button id="menu" aria-expanded="false" aria-controls="sections" hidden>Menu</button>
  </div>`;
}

export function renderBody(): string {
  return `
  <a class="skip-link" href="#main">Skip to content</a>
  ${renderTopbar()}
  <div id="stage"><canvas aria-hidden="true"></canvas></div>
  ${renderHero()}
  <main id="main">
    ${renderTrack()}
    ${renderWork()}
    ${renderApproach()}
    ${renderProjects()}
    ${renderActivity()}
    ${renderNotes()}
    ${renderContact()}
  </main>
  <footer class="shell colophon">
    <p>${escape(meta.name)} · ${escape(meta.location)}</p>
    <p class="muted">Built with TypeScript and WebGL2. No analytics, no cookies.</p>
    <a href="#top" class="return-link" aria-label="Return to top">${arrow}</a>
  </footer>`;
}
