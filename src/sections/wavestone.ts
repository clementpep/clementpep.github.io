import type { Lang } from '../data/briefs.ts';

const copy = {
  fr: {
    clients: 'Quelques clients accompagnés chez Wavestone',
    projects: 'projets IA pour le CAC 40',
    before: 'À la main',
    after: 'Agents IA',
  },
  en: {
    clients: 'Selected clients at Wavestone',
    projects: 'AI projects for CAC 40 firms',
    before: 'Manual',
    after: 'AI agents',
  },
  es: {
    clients: 'Algunos clientes con los que trabajé en Wavestone',
    projects: 'proyectos de IA · CAC 40',
    before: 'A mano',
    after: 'Agentes de IA',
  },
};

export function projectStat(lang: Lang): [string, string] {
  return ['≈10', copy[lang].projects];
}

// Client references belong to the consultancy as a whole, never to a case study.
export function references(lang: Lang) {
  return `<div class="client-marks" role="group" aria-label="${copy[lang].clients}">
    <img src="/logos/alstom.svg" alt="Alstom" width="141" height="28">
    <img src="/logos/engie.svg" alt="ENGIE" width="154" height="56">
    <img src="/logos/totalenergies.png" alt="TotalEnergies" width="208" height="152">
    <img src="/logos/bnp-paribas.svg" alt="BNP Paribas" width="222" height="44">
  </div>`;
}

function dial(minutes: number, label: string) {
  const hour = minutes === 60;
  const amount = hour ? '1 h' : minutes + ' min';
  return `<div class="duration">
    <span>${label}</span>
    <time datetime="${hour ? 'PT1H' : 'PT' + minutes + 'M'}">${amount}
      <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="57" stroke-opacity=".23"/>
        <circle cx="60" cy="60" r="49" stroke-opacity=".5" stroke-width="2.5" pathLength="60" stroke-dasharray=".13 .87" />
        <circle cx="60" cy="60" r="48" stroke-width="5" pathLength="12" stroke-dasharray=".047 .953" />
        <circle cx="60" cy="60" r="53.5" stroke-width="2" stroke-opacity=".23"/>
        <circle cx="60" cy="60" r="53.5" stroke-width="2" transform="rotate(-90 60 60)" pathLength="60" stroke-dasharray="${minutes} 60" stroke-linecap="round"/>
        <circle cx="60" cy="6.5" r="2.5" stroke="none" fill="currentColor" transform="rotate(${minutes * 6} 60 60)"/>
      </svg>
    </time>
  </div>`;
}

// Every tick is one minute. Both durations use the same one-hour scale.
export function purchaseTime(lang: Lang) {
  const x = copy[lang];
  return `<div class="purchase-time">
    ${dial(60, x.before)}
    <svg class="transfer" viewBox="0 0 120 60" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M1 30 C40 -26 76 72 119 30 M1 30 C50 94 75 -13 119 30" opacity=".58"/>
      <path d="M1 30 C47 -2 73 49 119 30 M1 30 C37 63 72 -5 119 30" opacity=".44"/>
      <path d="M1 30 H119 M110 25 L119 30 110 35" stroke-linejoin="round" />
      <path d="M1 30 C40 -26 76 72 119 30" stroke-width="3" stroke-linecap="round" class="pulse" pathLength="100" stroke-dasharray=".5 99.5"/>
    </svg>
    ${dial(5, x.after)}
  </div>`;
}
