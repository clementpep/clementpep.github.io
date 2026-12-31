import { projectStat, references, purchaseTime } from './wavestone.ts';
import { overview, snetorFigures, cockpits, workSections } from './snetor.ts';
import { azurePlan } from './azure-plan.ts';
import { catalogueExample } from './catalogue-example.ts';
import { catalogue, engieLink, type Lang, type Brief } from '../data/briefs.ts';
import { projects, timeline, hero, trainedMinimum } from '../data/content.ts';

export const escape = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const expand =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg>';
export const external =
  '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1 11 11 1M2 1h9v9"/></svg>';
const two = (n: number) => String(n).padStart(2, '0');
const results = timeline.filter((t) => t.org === 'wavestone');
const sentinel = projects.find(
  (p) => p.name === 'sentinelone-hf-hackathon',
)!.repo;
export const azureCount =
  Math.floor(parseInt(hero.figures[1].value) / 50) * 50 + '+';
const imagePath = (lang: Lang, key: string) =>
  '/studies/' + (lang === 'en' ? '' : lang + '/') + key + '.svg';

const copyFor = (lang: Lang) => (en: string, es: string, fr: string) =>
  ({ en, es, fr })[lang];

function figure(b: Brief, lang: Lang, compact: boolean) {
  const text = copyFor(lang);
  const award = b.key === 'sentinel',
    team = b.key === 'engie-team';
  const kind = award ? 'award' : team ? 'event' : 'study';
  const type = award
    ? 'Wavestone · Gradio'
    : team
      ? 'Hackathon · 2024'
      : ['slides', 'translation', 'freight'].includes(b.key)
        ? text('Illustration', 'Ilustración', 'Illustration')
        : text('Architecture', 'Arquitectura', 'Architecture');
  const alt = escape(b.alt);
  const caption = !compact
    ? ''
    : b.key === 'procurement'
      ? text('Diagram', 'Esquema', 'Schéma')
      : b.key === 'pim'
        ? text(
            'MCP server diagram',
            'Diagrama del servidor MCP',
            'Schéma du serveur MCP',
          )
        : b.key === 'pim-agents'
          ? text(
              'Deployment diagram',
              'Diagrama de despliegue',
              'Schéma de déploiement',
            )
          : b.key === 'freight'
            ? text(
                'Freight rates by port',
                'Fletes por puerto',
                'Tarifs de fret par port',
              )
            : text('Full diagram', 'Diagrama completo', 'Schéma complet');
  const title = escape(b.title);
  const label = caption
    ? caption + ' · ' + title
    : text(
        'Enlarge visual for',
        'Ampliar imagen de',
        'Agrandir le visuel du projet',
      ) +
      ' ' +
      title;
  const img = award
    ? `<img loading="lazy" decoding="async" src="/events/gradio.jpg" width="1080" height="1350" alt="${alt}"><div class="award-copy" aria-hidden="true"><img src="/logos/huggingface.svg" alt="" width="34" height="34"><span>Hugging Face × Gradio</span><strong>${text('Runner-up', '2.º puesto', '2e place')}</strong><span>AI Agents · 2025</span></div>`
    : team
      ? `<img loading="lazy" decoding="async" src="/events/engie-team.jpg" width="800" height="600" alt="${alt}"><img loading="lazy" decoding="async" src="/events/engie-meet.jpg" width="800" height="600" alt="${text('The gathering at Microsoft. Photograph by David Thieblemont.', 'Encuentro en Microsoft. Foto de David Thieblemont.', 'Rencontre chez Microsoft. Photo de David Thieblemont.')}">`
      : `<img loading="${compact ? 'eager' : 'lazy'}" decoding="async" src="${imagePath(lang, b.key)}" alt="${alt}" width="720" height="300">`;
  return `<figure class="evidence" data-kind="${compact ? 'reference' : kind}" data-source="${type}">${img}<button class="enlarge" aria-label="${label}" type="button" aria-haspopup="dialog" hidden>${caption ? `<span>${caption}</span>` : ''}${expand}</button></figure>`;
}
export type Stat = [string, string];
export function highlights(stats: Stat[]) {
  return `<dl class="highlights">${stats.map(([value, label]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
}
export function cases(lang: Lang) {
  const text = copyFor(lang);
  const { platform, deliveries, hackathon, infrastructure } = catalogue(lang);
  function section(
    key: string,
    index: string,
    label: string,
    stats: Stat[],
    intro: string,
    items: Brief[],
    kind: string,
    wrapper: string,
  ) {
    const offset = key === 'work' ? workSections.length : 0;
    const total = items.length + offset;
    const rows = items
      .map((b, i) => {
        const isCompetition = kind === 'repo';
        const source = isCompetition
          ? i === 0
            ? sentinel
            : i === 1
              ? sentinel + '#readme'
              : engieLink
          : '';
        const example = catalogueExample(b.key, lang);
        const comparison = b.key === 'procurement' ? purchaseTime(lang) : '';
        const dashboards = b.key === 'freight' ? cockpits(lang) : '';
        const plan = kind === 'infra-case' ? azurePlan(b.key, lang) : '';
        const context =
          kind === 'track'
            ? `<span class="origin"><img class="track__org--wavestone" src="/logos/wavestone.svg" alt="Wavestone" height="20">${results[i]!.year}</span>`
            : isCompetition
              ? `<span class="demo">${i < 2 ? 'Gradio · 2025' : 'Microsoft × ENGIE · 2024'}</span>`
              : `<span class="origin">${kind === 'card' ? (example ? 'Snetor · PIM' : 'Snetor') : 'Microsoft Azure'}</span>`;
        const summary = comparison
          ? text('How it works', 'Cómo funciona', 'Fonctionnement')
          : isCompetition
            ? i % 2
              ? text('Implementation', 'Implementación', 'Réalisation')
              : text('Result', 'Resultado', 'Résultat')
            : kind === 'track'
              ? text('Our work', 'Nuestro trabajo', 'Notre intervention')
              : plan || example || dashboards
                ? text('Details', 'Detalles', 'Détails')
                : text('How it works', 'Cómo funciona', 'Fonctionnement');
        const more = `<details class="story"><summary>${summary}</summary><p>${escape(b.detail)}</p>${!isCompetition && b.stack.length ? `<p class="tech">${b.stack.join(' · ')}</p>` : ''}</details>`;
        return `<article class="${kind} feature" data-case="${b.key}" id="case-${b.key}" data-reveal>
        <div class="case-meta"><span class="folio" aria-hidden="true">${two(i + offset + 1)} / ${two(total)}</span>${context}</div>
        <h3>${escape(b.title)}</h3>${comparison}<p class="result">${escape(b.result)}</p>
        ${b.key === 'ai-hub' ? `<p class="trained"><strong>${trainedMinimum}+</strong> ${text('people trained', 'personas formadas', 'personnes formées')}</p>` : ''}
        ${example}${plan}${dashboards}
        ${figure(b, lang, Boolean(example || plan || dashboards || comparison))}
        ${isCompetition ? `<div class="repository">${more}<a href="${source}">${i < 2 ? 'GitHub' : 'LinkedIn'} ${external}</a></div>` : more}
      </article>`;
      })
      .join('');
    return `<section class="section cases" id="${key}" aria-labelledby="${key}-title"><div class="shell">
      <header class="section__head">
        <h2 class="eyebrow" id="${key}-title"><span class="eyebrow__index">${index}</span>${label}</h2>
        ${highlights(stats)}${intro ? `<p class="scope">${intro}</p>` : ''}
        ${kind === 'track' ? references(lang) : ''}
      </header><div class="${wrapper}">${offset ? overview(lang, total) : ''}${rows}</div>
    </div></section>`;
  }
  return {
    wavestone: section(
      'track-record',
      '01',
      'Wavestone · ' +
        text('Senior Consultant', 'Consultor sénior', 'Consultant senior'),
      [
        projectStat(lang),
        [
          '4',
          text('years at Wavestone', 'años en Wavestone', 'ans chez Wavestone'),
        ],
      ],
      text(
        'I was one of the Principal Tech Leads and Senior FDEs in the firm’s AI Lab of around 50 consultants.',
        'Fui uno de los Principal Tech Leads y Senior FDE del AI Lab, que reunía a unos 50 consultores.',
        'J’étais l’un des Principal Tech Leads et Senior FDE de l’AI Lab, qui réunissait environ 50 consultants.',
      ),
      deliveries,
      'track',
      'tracks',
    ),
    snetor: section(
      'work',
      '02',
      'Snetor · ' + text('Head of AI', 'Director de IA', 'Directeur IA'),
      snetorFigures(lang),
      '',
      platform,
      'card',
      'bento',
    ),
    contests: section(
      'side-projects',
      '03',
      'Hackathons',
      [
        [text('2nd', '2.º', '2e'), 'Gradio · AI Agents'],
        ['Top 3', 'Microsoft × ENGIE'],
      ],
      '',
      hackathon,
      'repo',
      'repos',
    ),
    infra: section(
      'infra',
      '06',
      text(
        'Infrastructure · Azure',
        'Infraestructura · Azure',
        'Infrastructure · Azure',
      ),
      [
        [
          azureCount,
          text('Azure resources', 'recursos de Azure', 'ressources Azure'),
        ],
        [
          hero.figures[2].value,
          text('apps & jobs', 'apps y tareas', 'applications et tâches'),
        ],
      ],
      '',
      infrastructure,
      'infra-case',
      'infra-cases',
    ),
  };
}
