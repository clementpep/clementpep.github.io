import { projectStat } from './wavestone.ts';
import { cases, escape, external, azureCount } from './briefs.ts';
import { licenceStat } from './snetor.ts';
import { activitySummary } from './activity.ts';
import { buildRange } from '../data/activity.ts';
import { achievements } from './achievements.ts';
import { credentials, meta } from '../data/content.ts';
import type { Lang } from '../data/briefs.ts';
import { destinations } from '../data/navigation.ts';

import { languages, locales } from '../data/locales.ts';

const issuers = [
  {
    name: 'Anthropic',
    courses: ['Claude Code 101', 'Claude Code in Action'],
    image: 'anthropic.png',
    year: '',
  },
  {
    name: 'Hugging Face',
    courses: ['Model Context Protocol'],
    image: 'huggingface.svg',
    year: '2025',
  },
  {
    name: 'Dataiku',
    courses: ['Generative AI Practitioner'],
    image: 'dataiku.svg',
    year: '2025',
  },
  {
    name: 'Microsoft',
    courses: ['Azure AI Engineer Associate'],
    image: 'microsoft.png',
    year: '2025–26',
  },
];
const certificateCount = issuers.reduce(
  (count, issuer) => count + issuer.courses.length,
  0,
);

function featured(lang: Lang) {
  const [purchase, invoice, foundation, infrastructure] = {
    fr: [
      'par demande d’achat',
      'par facture fournisseur · Cockpit Finance',
      'Landing zone et CI/CD',
      'GitHub et environnements de développement avec Claude Code',
    ],
    en: [
      'per purchase request',
      'per supplier invoice · Finance dashboard',
      'Landing zone and CI/CD',
      'GitHub and development environments with Claude Code',
    ],
    es: [
      'por solicitud de compra',
      'por factura de proveedor · Panel de Finanzas',
      'Landing zone y CI/CD',
      'GitHub y entornos de desarrollo con Claude Code',
    ],
  }[lang];
  return `<div class="featured">
    <a href="#case-procurement"><span>Wavestone</span><strong>1 h → 5 min</strong><small>${purchase}</small>${external}</a>
    <a href="#case-fde"><span>Snetor</span><strong>2 h → 15 min</strong><small>${invoice}</small>${external}</a>
    <a href="#case-landing-zone"><span>Azure</span><strong>${foundation}</strong><small>${infrastructure}</small>${external}</a>
  </div>`;
}

function renderProfile(lang: Lang) {
  const es = lang === 'es',
    fr = lang === 'fr';
  const recent = buildRange('last');
  const stats = [
    projectStat(lang),
    licenceStat(lang),
    [
      '2',
      fr
        ? 'podiums en hackathon'
        : es
          ? 'podios en hackathons'
          : 'hackathon podiums',
    ],
    [
      String(certificateCount),
      fr
        ? 'certifications obtenues'
        : es
          ? 'certificaciones obtenidas'
          : 'certifications earned',
    ],
    [
      recent.total.toLocaleString(lang),
      fr
        ? 'contributions GitHub · 12 mois'
        : es
          ? 'contribuciones GitHub · 12 meses'
          : 'GitHub contributions · 12 months',
    ],
    [
      azureCount,
      fr ? 'ressources Azure' : es ? 'recursos de Azure' : 'Azure resources',
    ],
  ]
    .map(
      ([value, label]) =>
        `<div class="figure"><dt>${label}</dt><dd>${value}</dd></div>`,
    )
    .join('');
  return `<header class="hero" id="top">
    <div class="shell">
      <div class="intro">
        <div class="identity">
          <img class="headshot" src="/profile/clement-peponnet.jpg" width="460" height="460" decoding="async" alt="Clément Peponnet">
          <div>
            <p class="hero__eyebrow">${locales[lang].role} · Snetor<span>${es ? 'París, Francia' : 'Paris, France'}</span></p>
            <h1 class="hero__title" id="bio-title">Clément <em>Peponnet</em></h1>
            <div id="contact"><a href="mailto:${meta.email}">${meta.email} ${external}</a></div>
          </div>
        </div>
        <p class="field-role" lang="en">Forward Deployed Engineer <span>(FDE)</span></p>
        <p class="hero__about">${fr ? 'Je dirige l’IA chez Snetor. Avec les équipes métier, je conçois, code et déploie des outils comme le serveur MCP qui relie Claude à notre catalogue produits.' : es ? 'Dirijo el área de IA de Snetor. Junto con los equipos que las usan, diseño, programo y despliego herramientas como el servidor MCP que conecta Claude con nuestro catálogo de productos.' : 'I lead AI at Snetor. I design, code and deploy tools alongside the teams who use them. I built the MCP server that connects Claude to our product catalogue.'}</p>
      </div>
      ${featured(lang)}
      <details class="figures-more"><summary>${fr ? 'Autres chiffres' : es ? 'Más cifras' : 'More figures'}</summary>
        <dl class="hero__figures">${stats}</dl>
      </details>
      <div class="social">
        <button data-print class="with-js">${fr ? 'Imprimer le CV' : es ? 'Imprimir CV' : 'Print CV'}</button>
        <a href="${meta.linkedin}" rel="me">LinkedIn ${external}</a>
        <a href="${meta.github}" rel="me">GitHub ${external}</a>
      </div>
      <div class="reading-actions with-js">
        <a href="?view=3d">${fr ? 'Explorer en 3D' : es ? 'Explorar en 3D' : 'Explore in 3D'}</a>
        <button data-projects aria-haspopup="dialog">${fr ? 'Voir les projets' : es ? 'Ver proyectos' : 'View projects'}</button>
      </div>
    </div>
  </header>`;
}

function renderCredentials(lang: Lang) {
  const es = lang === 'es';
  const fr = lang === 'fr';
  const rows = issuers
    .map(({ name, courses, image, year }) => {
      const heading =
        name === 'Anthropic'
          ? `<a href="${meta.linkedin}/details/certifications/"><strong>${name}</strong> ${external}</a>`
          : `<strong>${name}</strong>`;
      const titles = courses
        .map((course) => `<p class="course" lang="en">${escape(course)}</p>`)
        .join('');
      return `<li><img alt="" width="32" height="32" src="/logos/${image}"><div>${heading}${titles}</div>${year ? `<small>${year}</small>` : ''}</li>`;
    })
    .join('');
  const education = credentials.education
    .map(
      (e, i) =>
        `<li><img width="32" height="32" src="/logos/${i ? 'ets.png' : 'arts-et-metiers.svg'}" alt=""><div><strong>${escape(e.school)}</strong><p>${fr ? (i ? 'Spécialisation en science des données' : 'Diplôme d’ingénieur') : es ? (i ? 'Especialización en ciencia de datos' : 'Título de ingeniería') : escape(e.degree)}</p></div><small>${e.year}</small></li>`,
    )
    .join('');
  return `<section class="section" id="certifications" aria-labelledby="certifications-title"><div class="shell">
    <header class="section__head"><h2 class="eyebrow" id="certifications-title"><span class="eyebrow__index">04</span>${es ? 'Certificaciones' : 'Certifications'}</h2></header>
    <ul class="issuers">${rows}</ul>
    <h3 class="eyebrow education">${fr ? 'Formation' : es ? 'Formación' : 'Education'}</h3>
    <ul class="issuers">${education}</ul>
  </div></section>`;
}
function renderActivity(lang: Lang) {
  return `<section class="section" id="activity" aria-labelledby="activity-title"><div class="shell">
    <header class="section__head"><h2 class="eyebrow" id="activity-title"><span class="eyebrow__index">05</span>GitHub</h2></header>
    ${activitySummary(lang)}${achievements(lang)}
  </div></section>`;
}

function renderTopbar(lang: Lang) {
  const es = lang === 'es',
    fr = lang === 'fr';
  const links = destinations
    .filter((c) => c.id !== 'profile')
    .map((c) => `<a href="#${c.id}">${c[lang]}</a>`)
    .join('');
  return `<div class="progress" aria-hidden="true"></div>
  <div class="topbar" data-visible="false">
    <a class="topbar__name" href="#top"><span class="author">${escape(meta.name)}</span><span class="piece" lang="en">The <i>Cognitive Core</i></span></a>
    <nav class="topbar__nav" id="sections" aria-label="${fr ? 'Rubriques' : es ? 'Secciones' : 'Sections'}">${links}</nav>
    <button id="motion" hidden>${es ? 'Pausa' : 'Pause'}</button>
    <button id="menu" aria-expanded="false" aria-controls="sections" hidden>${es ? 'Menú' : 'Menu'}</button>
    <nav class="languages" aria-label="${fr ? 'Langue' : es ? 'Idioma' : 'Language'}">${languages.map((l) => `<a data-lang="${l}" lang="${l}" hreflang="${l}" href="${locales[l].path}" aria-label="${l.toUpperCase()} · ${locales[l].name}" ${lang === l ? 'aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('')}</nav>
  </div>`;
}

export function renderBody(lang: Lang = 'en') {
  const es = lang === 'es';
  const { wavestone, snetor, infra, contests } = cases(lang);
  return `<a class="skip-link" href="#main">${lang === 'fr' ? 'Aller au contenu' : es ? 'Saltar al contenido' : 'Skip to content'}</a>
  ${renderTopbar(lang)}
  <noscript><nav class="plain-index">${destinations
    .filter((d) => d.stone)
    .map((d) => `<a href="#${d.id}">${d[lang]}</a>`)
    .join('')}</nav></noscript>
  <div id="stage"><canvas aria-hidden="true"></canvas></div>
  ${renderProfile(lang)}
  <main id="main">
    ${wavestone}${snetor}${contests}${renderCredentials(lang)}${renderActivity(lang)}${infra}
  </main>
  <footer class="shell colophon"><p>${escape(meta.name)} · ${es ? 'París, Francia' : 'Paris, France'}</p><a href="#top" class="return-link">${lang === 'fr' ? 'Haut de page' : es ? 'Volver arriba' : 'Back to top'} ↑</a></footer>`;
}
