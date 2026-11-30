import { approach, contact, credentials, hero, meta, notes, positioning, projects, stack, timeline, work } from '../data/content.ts';
import { useCases } from '../data/use-cases.ts';
import {
  allTimeTotal,
  buildRange,
  currentStreak,
  formatDate,
  formatNumber,
  longestStreak,
  rangeIds,
} from '../data/activity.ts';

/**
 * The whole document body, built as a string at build time by
 * scripts/prerender.mjs. The shipped HTML is complete and readable with
 * scripting disabled: counters and reveals are already in their final state
 * here, and the JavaScript only replays them.
 *
 * Editorial rule: every block opens on a figure and one sentence of value.
 * The how — the problem, the call, the trade-off — sits one click deeper.
 */

const escape = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const chips = (items: readonly string[]): string =>
  `<ul class="chips">${items.map((s) => `<li>${escape(s)}</li>`).join('')}</ul>`;

interface SectionOptions {
  id: string;
  index: string;
  eyebrow: string;
  title: string;
  lede?: string;
  body: string;
}

function section({ id, index, eyebrow, title, lede, body }: SectionOptions): string {
  return `<section class="section" id="${id}" aria-labelledby="${id}-title">
    <div class="shell">
      <header class="section__head" data-reveal>
        <p class="eyebrow"><span class="eyebrow__index">${index}</span>${escape(eyebrow)}</p>
        <h2 class="section__title" id="${id}-title">${escape(title)}</h2>
        ${lede ? `<p class="section__lede">${escape(lede)}</p>` : ''}
      </header>
      ${body}
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ hero -- */

function renderHero(): string {
  const last = buildRange('last');
  const streak = currentStreak();
  const lines = hero.headline
    .map((line, i) => `<span class="hero__line" style="--i:${i}"><span>${escape(line)}</span></span>`)
    .join('');
  const live = [{ value: formatNumber(last.total), label: `GitHub contributions in the last 12 months — ${streak.length}-day streak running` }];
  const figures = [...live, ...hero.figures]
    .map(
      (f, i) => `<div class="figure" style="--i:${i}"><dt>${escape(f.label)}</dt><dd>${escape(f.value)}</dd></div>`,
    )
    .join('');

  return `<header class="hero" id="top">
    <div class="shell">
      <p class="hero__eyebrow"><img class="hero__brand" src="/logos/snetor.png" alt="Snetor" width="112" height="30" />${escape(meta.role)}</p>
      <h1 class="hero__title"><span class="visually-hidden">${escape(meta.name)} — </span>${lines}</h1>
      <p class="hero__about">${escape(hero.about)}</p>
      <div class="hero__cta">
        <a class="btn btn--primary" href="#activity">See the activity</a>
        <a class="btn" href="#work">The work</a>
        <a class="btn" href="${meta.linkedin}" rel="me">LinkedIn</a>
        <a class="btn" href="${meta.github}" rel="me">GitHub</a>
      </div>
      <dl class="hero__figures">${figures}</dl>
      ${renderStackStrip()}
    </div>
  </header>`;
}

/* ------------------------------------------------------------------ work -- */

function renderWork(): string {
  const cards = work
    .map(
      (w, i) => `
      <article class="card card--${i + 1}" data-reveal data-spotlight>
        <div class="card__top">
          <span class="card__logos" aria-hidden="true">${w.logos.map((l) => `<img src="/logos/${l}.png" alt="" width="28" height="28" loading="lazy" />`).join('')}</span>
          <span class="badge badge--${w.state === 'shipped' ? 'ok' : 'wip'}">${escape(w.state === 'shipped' ? 'In production' : w.state === 'in build' ? 'In build' : w.state === 'postponed' ? 'Postponed' : 'In design')}</span>
        </div>
        <p class="card__kpi">${escape(w.kpi.value)}</p>
        <p class="card__kpi-label">${escape(w.kpi.label)}</p>
        <h3 class="card__title">${escape(w.title)}</h3>
        <p class="card__summary">${escape(w.summary)}</p>
        ${chips(w.stack)}
        <details class="story">
          <summary>How it was decided</summary>
          <dl>
            <dt>Before</dt><dd>${escape(w.problem)}</dd>
            <dt>The call</dt><dd>${escape(w.decision)}</dd>
            <dt>Result</dt><dd>${escape(w.outcome)}</dd>
          </dl>
        </details>
      </article>`,
    )
    .join('');

  return section({
    id: 'work',
    index: '02',
    eyebrow: 'Work at Snetor',
    title: 'What runs because of it.',
    lede: 'Seven pieces of one platform. Each one started from a business cost, and each one is judged on a number.',
    body: `<div class="bento">${cards}</div>`,
  });
}

/* -------------------------------------------------------------- activity -- */

/** The flat calendar the 3D map replaces: also the no-WebGL, no-JS final state. */
function renderFlatCalendar(range: ReturnType<typeof buildRange>): string {
  const pitch = 13;
  const cell = 10.5;
  const width = range.weeks * pitch;
  const height = 7 * pitch;
  const cells = range.days
    .map(
      (d) =>
        `<rect x="${d.week * pitch}" y="${d.weekday * pitch}" width="${cell}" height="${cell}" rx="2" class="lvl-${d.level}"><title>${d.count} contributions on ${formatDate(d.date)}</title></rect>`,
    )
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Contribution calendar, ${escape(range.label)}">${cells}</svg>`;
}

function stat(value: number, suffix: string, label: string, detail: string): string {
  const decimals = Number.isInteger(value) ? 0 : 2;
  const shown = value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `<div class="stat" data-reveal>
    <p class="stat__value"><span data-count="${value}" data-suffix="${escape(suffix)}">${shown}${escape(suffix)}</span></p>
    <p class="stat__label">${escape(label)}</p>
    <p class="stat__detail">${escape(detail)}</p>
  </div>`;
}

function renderActivity(): string {
  const last = buildRange('last');
  const current = currentStreak();
  const longest = longestStreak();
  const pct = Math.round((last.active / last.span) * 100);

  const stats = [
    stat(last.total, '', 'contributions in 12 months', `${formatNumber(allTimeTotal())} since joining GitHub`),
    stat(current.length, '', 'day streak, running', current.start ? `every day since ${formatDate(current.start)}` : 'starts today'),
    stat(longest.length, '', 'day longest streak', longest.start && longest.end ? `${formatDate(longest.start)} → ${formatDate(longest.end)}` : ''),
    stat(pct, '%', 'of days active', `${last.active} of the last ${last.span} days`),
  ].join('');

  const buttons = rangeIds()
    .map(
      (r) =>
        `<button type="button" data-range="${r.id}" aria-pressed="${r.id === 'last'}">${escape(r.label)}</button>`,
    )
    .join('');

  return section({
    id: 'activity',
    index: '01',
    eyebrow: 'Activity',
    title: 'Hands on the code, every day.',
    lede: 'The platform lives in private repositories, so the GitHub calendar is its only public trace. Refreshed every night — drag it around.',
    body: `
      <div class="stats">${stats}</div>
      <div class="activity" data-reveal>
        <div class="activity__bar">
          <div class="activity__ranges" role="group" aria-label="Period shown">${buttons}</div>
          <p class="activity__hint">Drag to orbit · hover a bar · <button type="button" data-reset>reset view</button></p>
        </div>
        <div class="activity__stage">
          <div class="activity__poster">${renderFlatCalendar(last)}</div>
          <canvas class="activity__canvas" role="img" aria-label="Three-dimensional contribution calendar. Bar height follows the number of contributions that day."></canvas>
          <div class="activity__months" aria-hidden="true"></div>
          <div class="activity__tooltip" role="status" hidden></div>
        </div>
        <dl class="activity__figures">
          <div><dt>Contributions · <span data-stat="label">${escape(last.label)}</span></dt><dd data-stat="total">${formatNumber(last.total)}</dd></div>
          <div><dt>Active days</dt><dd data-stat="active">${last.active} / ${last.span}</dd></div>
          <div><dt>Best day · <span data-stat="best-date">${formatDate(last.best.date)}</span></dt><dd data-stat="best">${formatNumber(last.best.count)}</dd></div>
          <div><dt>Longest streak · <span data-stat="longest-dates">${last.longest.start && last.longest.end ? `${formatDate(last.longest.start)} → ${formatDate(last.longest.end)}` : '—'}</span></dt><dd data-stat="longest">${last.longest.length} days</dd></div>
        </dl>
      </div>`,
  });
}

/* -------------------------------------------------------------- approach -- */

const LEVER_LABEL: Record<string, string> = {
  train: 'Train',
  multiply: 'Multiply',
  transform: 'Transform',
  paused: 'Transform, postponed',
  open: 'Not started',
};

/** The audit's use-case map, redrawn from positions only: no bubble carries a name. */
function renderUseCaseMap(): string {
  const [x0, x1, y0, y1] = [70, 980, 24, 500];
  const px = (x: number) => x0 + x * (x1 - x0);
  const py = (y: number) => y1 - y * (y1 - y0);
  const midX = px(0.5);
  const midY = py(0.5);
  const bubbles = [...useCases]
    .sort((a, b) => b[2] - a[2])
    .map(
      ([x, y, r, lever], i) =>
        `<circle cx="${px(x).toFixed(1)}" cy="${py(y).toFixed(1)}" r="${(r * 0.62).toFixed(1)}" class="b b--${lever}" style="--i:${i}"><title>${LEVER_LABEL[lever]}</title></circle>`,
    )
    .join('');
  const legend = (['train', 'multiply', 'transform', 'open'] as const)
    .map((l) => `<li><span class="key key--${l}"></span>${LEVER_LABEL[l]}</li>`)
    .join('');

  return `<figure class="map" data-reveal>
    <svg viewBox="0 0 1000 540" role="img" aria-labelledby="map-title map-desc">
      <title id="map-title">${escape(approach.map.title)}</title>
      <desc id="map-desc">${escape(approach.map.caption)}</desc>
      <rect x="${x0}" y="${y0}" width="${midX - x0}" height="${midY - y0}" class="q" />
      <rect x="${midX}" y="${y0}" width="${x1 - midX}" height="${midY - y0}" class="q" />
      <line x1="${midX}" y1="${y0}" x2="${midX}" y2="${y1}" class="axis-mid" />
      <line x1="${x0}" y1="${midY}" x2="${x1}" y2="${midY}" class="axis-mid" />
      <line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" class="axis" />
      <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y1}" class="axis" />
      <text x="${x1}" y="${y1 + 30}" class="al" text-anchor="end">Delivery complexity →</text>
      <text x="${x0 - 18}" y="${y0}" class="al" text-anchor="end" transform="rotate(-90 ${x0 - 18} ${y0})">Business value →</text>
      ${bubbles}
      <text x="${x0 + 14}" y="${y0 + 26}" class="ql">QUICK WINS</text>
      <text x="${x1 - 14}" y="${y0 + 26}" class="ql" text-anchor="end">STRUCTURAL PROJECTS</text>
    </svg>
    <figcaption><ul class="legend">${legend}</ul><p>${escape(approach.map.caption)}</p></figcaption>
  </figure>`;
}

function renderApproach(): string {
  const stats = approach.counters.map((c) => stat(c.value, c.suffix, c.label, c.detail)).join('');
  const levers = approach.levers
    .map(
      (l, i) => `
      <article class="lever lever--${l.id}" data-lever="${l.id}" data-reveal tabindex="0">
        <p class="lever__index">0${i + 1}</p>
        <h3 class="lever__name">${escape(l.name)}</h3>
        <p class="lever__who">${escape(l.who)}</p>
        <p class="lever__line">${escape(l.line)}</p>
        <p class="lever__figure"><strong>${escape(l.figure.value)}</strong> ${escape(l.figure.label)}</p>
      </article>`,
    )
    .join('');
  const facts = positioning.facts
    .map((f) => `<div><dt>${escape(f.label)}</dt><dd>${escape(f.value)}</dd></div>`)
    .join('');

  return section({
    id: 'approach',
    index: '03',
    eyebrow: 'Approach',
    title: 'Audit first. Then three levers.',
    lede: 'Seven months from the first interview to tools in daily use. The roadmap came out of the audit, not out of a vendor deck.',
    body: `<div class="stats">${stats}</div>
      <div class="levers" data-levers>${levers}</div>
      ${renderUseCaseMap()}
      <dl class="facts" data-reveal>${facts}</dl>`,
  });
}

/* ----------------------------------------------------------------- stack -- */

/** The stack as a slow logo strip at the foot of the hero. */
function renderStackStrip(): string {
  const tiles = stack.marks
    .map(
      (m) =>
        `<li class="logo"><img src="/logos/${m.slug}.png" alt="" width="36" height="36" loading="lazy" decoding="async" /><span>${escape(m.label)}</span></li>`,
    )
    .join('');

  return `<div class="hero__stack" aria-label="Stack">
      <p class="hero__stack-label">${escape(stack.standfirst)}</p>
      <div class="marquee">
        <ul class="marquee__track">${tiles}</ul>
        <ul class="marquee__track" aria-hidden="true">${tiles}</ul>
      </div>
    </div>`;
}

/* ------------------------------------------------------------- track record */

function renderTrack(): string {
  const entries = timeline
    .map(
      (e) => `
      <li class="track" data-reveal>
        <div class="track__impact"><img class="track__org track__org--${e.org}" src="/logos/${e.org}.svg" alt="${e.org === 'wavestone' ? 'Wavestone' : 'Hugging Face'}" height="22" loading="lazy" /><strong>${escape(e.impact.value)}</strong><span>${escape(e.impact.label)}</span></div>
        <div class="track__main">
          <p class="track__meta">${escape(e.year)} · ${escape(e.context)}${e.accolade ? ` <span class="badge badge--star">${escape(e.accolade)}</span>` : ''}</p>
          <h3 class="track__title">${escape(e.title)}</h3>
          <details class="story story--inline">
            <summary>Details</summary>
            <p>${escape(e.body)}</p>
          </details>
          ${chips(e.stack)}
        </div>
      </li>`,
    )
    .join('');

  return section({
    id: 'track-record',
    index: '04',
    eyebrow: 'Before Snetor',
    title: 'Four years shipping GenAI for large enterprises.',
    lede: 'At Wavestone, from first MVP to production, with the executive committee in the room.',
    body: `<ol class="tracks">${entries}</ol>`,
  });
}

/* ----------------------------------------------------------------- notes -- */

function renderNotes(): string {
  const items = notes
    .map(
      (n) => `
      <details class="note" data-reveal>
        <summary>
          <span class="note__title">${escape(n.title)}</span>
          <span class="note__standfirst">${escape(n.standfirst)}</span>
        </summary>
        <div class="note__body">${n.body.map((p) => `<p>${escape(p)}</p>`).join('')}</div>
      </details>`,
    )
    .join('');

  return section({
    id: 'notes',
    index: '05',
    eyebrow: 'Point of view',
    title: 'What I keep having to argue.',
    body: `<div class="notes">${items}</div>`,
  });
}

/* ------------------------------------------------------------------- oss -- */

function renderProjects(): string {
  const cards = projects
    .map(
      (p) => `
      <article class="repo" data-reveal data-spotlight>
        <p class="repo__name"><a href="${p.repo}">${escape(p.name)} <span aria-hidden="true">↗</span></a></p>
        <p class="repo__blurb">${escape(p.blurb)}</p>
        ${chips(p.stack)}
      </article>`,
    )
    .join('');

  return section({
    id: 'side-projects',
    index: '06',
    eyebrow: 'Side projects',
    title: 'Built on weekends, used by real people.',
    body: `<div class="repos">${cards}</div>`,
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
        `<li>${ISSUER_LOGO[e.school] ? `<img src="/logos/${ISSUER_LOGO[e.school]}" alt="" width="28" height="28" loading="lazy" />` : '<span class="cred__blank"></span>'}<span>${escape(e.school)} — ${escape(e.degree)}</span><span class="muted">${e.year} · ${escape(e.detail)}</span></li>`,
    )
    .join('');

  return section({
    id: 'contact',
    index: '07',
    eyebrow: 'Contact',
    title: 'Let’s talk.',
    lede: contact.body,
    body: `
      <div class="contact">
        <div class="contact__links" data-reveal>
          <a class="btn btn--primary" href="mailto:${meta.email}">${escape(meta.email)}</a>
          <a class="btn" href="${meta.linkedin}" rel="me">LinkedIn</a>
          <a class="btn" href="${meta.github}" rel="me">GitHub</a>
        </div>
        <div class="creds" data-reveal>
          <div><h3>Certifications</h3><ul>${certs}</ul></div>
          <div><h3>Education</h3><ul>${education}</ul></div>
        </div>
        <p class="muted contact__hint">${escape(contact.cvHint)}</p>
      </div>`,
  });
}

/* ------------------------------------------------------------------ shell -- */

function renderTopbar(): string {
  const links = [
    ['activity', 'Activity'],
    ['work', 'Work'],
    ['approach', 'Approach'],
    ['track-record', 'Before'],
    ['notes', 'Notes'],
    ['contact', 'Contact'],
  ]
    .map(([id, label]) => `<a href="#${id}">${label}</a>`)
    .join('');

  return `<div class="progress" aria-hidden="true"></div>
  <div class="topbar" data-visible="false">
    <a class="topbar__name" href="#top">${escape(meta.name)}</a>
    <nav class="topbar__nav" aria-label="Sections">${links}</nav>
  </div>`;
}

export function renderBody(): string {
  return `
  <a class="skip-link" href="#main">Skip to content</a>
  ${renderTopbar()}
  ${renderHero()}
  <main id="main">
    ${renderActivity()}
    ${renderWork()}
    ${renderApproach()}
    ${renderTrack()}
    ${renderNotes()}
    ${renderProjects()}
    ${renderContact()}
  </main>
  <footer class="shell colophon">
    <p>${escape(meta.name)} · ${escape(meta.location)}</p>
    <p class="muted">Built with TypeScript and raw WebGL2. No analytics, no cookies.</p>
  </footer>`;
}
