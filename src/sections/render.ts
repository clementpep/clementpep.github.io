import {
  contact,
  credentials,
  hero,
  meta,
  metrics,
  notes,
  positioning,
  projects,
  stack,
  timeline,
  work,
} from '../data/content.ts';
import { renderFigures } from './charts.ts';

/**
 * The whole document body, built as a string at build time by
 * scripts/prerender.mjs. Nothing here runs in the browser — the shipped HTML is
 * complete and readable with scripting disabled, which is the only way the
 * "works without JS" claim can be true on a site whose copy lives in a module.
 */

const escape = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

interface SectionOptions {
  id: string;
  marker: string;
  body: string;
  labelledBy?: string;
}

function section({ id, marker, body, labelledBy }: SectionOptions): string {
  const labelled = labelledBy ? ` aria-labelledby="${labelledBy}"` : '';
  return `<section class="section" id="${id}"${labelled}>
    <div class="shell section__inner">
      <p class="section__marker" aria-hidden="true">${marker}</p>
      <div class="section__body">${body}</div>
    </div>
  </section>`;
}

/* ------------------------------------------------------------------ hero -- */

function renderHero(): string {
  const lines = hero.headline
    .map((line) => `<span class="hero__line"><span>${escape(line)}</span></span>`)
    .join('');

  return `<header class="hero" id="top">
    <div class="hero__poster" aria-hidden="true"></div>
    <canvas class="hero__canvas" aria-hidden="true"></canvas>
    <div class="hero__scrim" aria-hidden="true"></div>
    <div class="shell">
      <p class="eyebrow">${escape(hero.eyebrow)}</p>
      <h1 class="hero__headline">${lines}</h1>
      <div class="hero__foot">
        <p class="hero__standfirst">${escape(hero.standfirst)}</p>
        <p class="hero__cue" aria-hidden="true">${escape(hero.scrollCue)}</p>
      </div>
    </div>
  </header>`;
}

/* -------------------------------------------------------------- position -- */

function renderPositioning(): string {
  const paragraphs = positioning.body.map((p) => `<p>${escape(p)}</p>`).join('');
  const facts = positioning.facts
    .map((f) => `<div><dt>${escape(f.label)}</dt><dd>${escape(f.value)}</dd></div>`)
    .join('');

  return section({
    id: 'position',
    marker: 'Position',
    labelledBy: 'position-title',
    body: `
      <h2 class="section__title" id="position-title">${escape(meta.name)} — ${escape(meta.role)}, ${escape(
        meta.company,
      )}</h2>
      <div class="prose">${paragraphs}</div>
      <dl class="facts">${facts}</dl>`,
  });
}

/* ----------------------------------------------------------------- stack -- */

/**
 * The logo strip.
 *
 * Marks sit on light tiles rather than being desaturated on the dark ground.
 * That is not a stylistic preference: several of these logos are dark glyphs
 * with no light variant, and a couple ship an opaque white plate, so a
 * grayscale-at-rest treatment made half the strip either invisible or a white
 * rectangle. On a light tile every mark renders as its designer intended, and
 * the strip carries brand colour permanently instead of only on hover.
 *
 * Width is left free and cap height fixed, so a wordmark stays a wordmark
 * instead of being squeezed into the same square as an icon.
 */
function renderStack(): string {
  const marks = stack.marks
    .map(
      (mark) => `
      <li>
        <img src="/logos/${mark.slug}.png" alt="${escape(mark.label)}" title="${escape(
          mark.label,
        )}" width="88" height="88" loading="lazy" decoding="async" />
      </li>`,
    )
    .join('');

  return section({
    id: 'stack',
    marker: 'Stack',
    labelledBy: 'stack-title',
    body: `
      <p class="eyebrow">Built on</p>
      <h2 class="section__title" id="stack-title">${escape(stack.title)}</h2>
      <p class="standfirst">${escape(stack.standfirst)}</p>
      <ul class="stack" data-reveal>${marks}</ul>`,
  });
}

/* ------------------------------------------------------------------ work -- */

function renderWork(): string {
  /* Outcome leads and the backstory folds away. The print stylesheet already
     took this position — it drops every beat but the outcome, on the grounds
     that a CV is a record and the problem and the decision are what the
     interview is for. Collapsing them on screen applies the same edit to the
     reader who has not committed to seven case studies yet. */
  const items = work
    .map(
      (item) => `
      <article class="work" data-reveal>
        <div class="work__head">
          <p class="state" data-state="${item.state}">${item.state}</p>
          <h3 class="work__title">${escape(item.title)}</h3>
          <ul class="work__stack">${item.stack.map((s) => `<li>${escape(s)}</li>`).join('')}</ul>
        </div>
        <div class="beats">
          <div class="beat beat--outcome"><p class="beat__label">Outcome</p><p>${escape(
            item.outcome,
          )}</p></div>
          <details class="backstory">
            <summary><span>Problem and decision</span></summary>
            <div class="backstory__body">
              <div class="beat"><p class="beat__label">Problem</p><p>${escape(item.problem)}</p></div>
              <div class="beat"><p class="beat__label">Decision</p><p>${escape(item.decision)}</p></div>
            </div>
          </details>
        </div>
      </article>`,
    )
    .join('');

  return section({
    id: 'work',
    marker: 'Now',
    labelledBy: 'work-title',
    body: `
      <p class="eyebrow">Currently building</p>
      <h2 class="section__title" id="work-title">Seven things standing where there was nothing eighteen months ago.</h2>
      <p class="standfirst">Each of these started as a business problem someone had stopped expecting anyone to fix. The state chip is honest: not all of it is in production.</p>
      <div class="work-list">${items}</div>`,
  });
}

/* --------------------------------------------------------------- metrics -- */

function renderMetrics(): string {
  const counters = metrics.counters
    .map(
      (c) => `
      <div class="counter" data-reveal>
        <p class="counter__value" data-count="${c.value}" data-suffix="${escape(c.suffix)}">${
          c.value
        }${escape(c.suffix)}</p>
        <p class="counter__label">${escape(c.label)}</p>
        <p class="counter__detail">${escape(c.detail)}</p>
      </div>`,
    )
    .join('');

  return section({
    id: 'evidence',
    marker: 'Evidence',
    labelledBy: 'evidence-title',
    body: `
      <p class="eyebrow">Measured</p>
      <h2 class="section__title" id="evidence-title">${escape(metrics.title)}</h2>
      <p class="standfirst">${escape(metrics.standfirst)}</p>
      <div class="counters">${counters}</div>
      ${renderFigures()}`,
  });
}

/* -------------------------------------------------------------- timeline -- */

function renderTimeline(): string {
  const entries = timeline
    .map(
      (entry) => `
      <article class="entry" data-reveal>
        <p class="entry__year num">${escape(entry.year)}</p>
        <div>
          <h3 class="entry__title">${escape(entry.title)}</h3>
          <p class="entry__context">${escape(entry.context)}</p>
          <p class="entry__body">${escape(entry.body)}</p>
          ${entry.accolade ? `<p class="entry__accolade">${escape(entry.accolade)}</p>` : ''}
        </div>
      </article>`,
    )
    .join('');

  return section({
    id: 'track-record',
    marker: 'Before',
    labelledBy: 'track-title',
    body: `
      <p class="eyebrow">Track record</p>
      <h2 class="section__title" id="track-title">Four years shipping GenAI into organisations that do not enjoy surprises.</h2>
      <div class="timeline">${entries}</div>`,
  });
}

/* ----------------------------------------------------------------- notes -- */

function renderNotes(): string {
  const items = notes
    .map(
      (note) => `
      <details class="note" id="${note.id}">
        <summary>
          <div>
            <h3 class="note__title">${escape(note.title)}</h3>
            <p class="note__standfirst">${escape(note.standfirst)}</p>
          </div>
          <span class="note__toggle" aria-hidden="true">Read</span>
        </summary>
        <div class="note__body">${note.body.map((p) => `<p>${escape(p)}</p>`).join('')}</div>
      </details>`,
    )
    .join('');

  return section({
    id: 'notes',
    marker: 'Notes',
    labelledBy: 'notes-title',
    body: `
      <p class="eyebrow">Positions</p>
      <h2 class="section__title" id="notes-title">Three arguments I keep having, written down once.</h2>
      <div class="notes">${items}</div>`,
  });
}

/* -------------------------------------------------------------- projects -- */

function renderProjects(): string {
  const items = projects
    .map(
      (project) => `
      <article class="project" data-reveal>
        <a class="project__name" href="${project.repo}" rel="noopener">${escape(project.name)}</a>
        <p>${escape(project.blurb)}</p>
        <p class="project__stack">${project.stack.map(escape).join(' · ')}</p>
      </article>`,
    )
    .join('');

  return section({
    id: 'projects',
    marker: 'Side',
    labelledBy: 'projects-title',
    body: `
      <p class="eyebrow">Open source</p>
      <h2 class="section__title" id="projects-title">Things built outside working hours.</h2>
      <div class="projects">${items}</div>`,
  });
}

/* ------------------------------------------------------ credentials/contact */

function renderContact(): string {
  const certs = credentials.certifications
    .map(
      (c) => `<li><span><b>${escape(c.name)}</b><br /><small>${escape(c.issuer)}</small></span><time>${escape(
        c.year,
      )}</time></li>`,
    )
    .join('');

  const education = credentials.education
    .map(
      (e) => `<li><span><b>${escape(e.school)}</b><br /><small>${escape(e.degree)} — ${escape(
        e.detail,
      )}</small></span><time>${escape(e.year)}</time></li>`,
    )
    .join('');

  return section({
    id: 'contact',
    marker: 'Contact',
    labelledBy: 'contact-title',
    body: `
      <p class="eyebrow">Get in touch</p>
      <h2 class="section__title" id="contact-title">${escape(contact.title)}</h2>
      <p class="standfirst">${escape(contact.body)}</p>
      <div class="contact__links">
        <a class="contact__link" href="${meta.linkedin}" rel="noopener"><span>01</span>LinkedIn</a>
        <a class="contact__link" href="mailto:${meta.email}"><span>02</span>${escape(meta.email)}</a>
        <a class="contact__link" href="${meta.github}" rel="noopener"><span>03</span>GitHub</a>
      </div>
      <p class="contact__hint">${escape(contact.cvHint)}</p>
      <div class="creds">
        <div>
          <h3>Certifications</h3>
          <ul>${certs}</ul>
        </div>
        <div>
          <h3>Education</h3>
          <ul>${education}</ul>
        </div>
      </div>`,
  });
}

/* ------------------------------------------------------------------ shell -- */

function renderTopbar(): string {
  const links = [
    ['position', 'Position'],
    ['work', 'Now'],
    ['evidence', 'Evidence'],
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
  <a class="skip-link" href="#position">Skip to content</a>
  ${renderTopbar()}
  ${renderHero()}
  <main id="main">
    ${renderPositioning()}
    ${renderStack()}
    ${renderWork()}
    ${renderMetrics()}
    ${renderTimeline()}
    ${renderNotes()}
    ${renderProjects()}
    ${renderContact()}
  </main>
  <footer class="shell colophon">
    <p>${escape(meta.name)} — ${escape(meta.location)}</p>
    <p>Built with TypeScript, three.js and no analytics.</p>
  </footer>`;
}
