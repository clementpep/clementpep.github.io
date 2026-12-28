import type { Lang } from '../data/briefs.ts';
import { priorityMap } from './priority-map.ts';

// The public figures are totals across the group. Individual audit ratings
// and real examples from internal systems stay outside the portfolio.
const copy = {
  fr: {
    licences: 'licences Claude Enterprise',
    cases: 'cas d’usage identifiés',
    balance: 'Le bilan',
    before: 'À mon arrivée',
    today: 'Aujourd’hui',
    opening:
      'J’ai audité les besoins des métiers, défini la stratégie IA et construit le socle Azure du groupe.',
    rows: [
      ['Ni audit ni stratégie IA', 'Feuille de route IA'],
      ['Entra ID seul', 'Entra ID et landing zone Azure'],
      ['Pas de plateforme de données', 'Microsoft Fabric'],
    ],
    audit: 'Qui prend le relais ?',
    auditIntro:
      'J’ai croisé valeur métier et complexité pour fixer les priorités et choisir qui intervient.',
    path: 'Du besoin à la production',
    pathIntro:
      'Pour le cockpit Finance, l’objectif est de contrôler les factures dès leur dépôt, au lieu d’attendre la veille du paiement.',
    steps: [
      [
        'Cadrage',
        'Avec l’équipe, je définis le besoin et le résultat attendu.',
      ],
      ['Prototype · POC', 'Je teste la faisabilité sur un cas réel.'],
      [
        'Premier déploiement · MVP',
        'Je déploie une version pilote et l’améliore avec les testeurs.',
      ],
      [
        'Production et adoption',
        'J’intègre l’outil au travail quotidien et revois le processus avec l’équipe.',
      ],
    ],
    print:
      'J’ai défini la stratégie IA à partir d’un audit des métiers et construit le socle Azure. Au-delà des accès Entra ID, le groupe dispose désormais d’une landing zone et d’une plateforme Microsoft Fabric. J’ai formé plus de 40 personnes. J’encadre les AI Champions. Avec le département IA, je mène les projets complexes du cadrage à la mise en production, en passant par le POC et le MVP testé par les métiers.',
    tools: [
      [
        'Finance',
        'Département IA',
        'Contrôler les factures fournisseurs dès leur dépôt et rapprocher les encaissements clients.',
      ],
      [
        'Logistique',
        'AI Champions',
        'Suivre les commandes et les dates prévues de départ et d’arrivée.',
      ],
      [
        'Fret',
        'Équipe transport',
        'Comparer les tarifs maritimes par port avant de préparer un devis.',
      ],
    ],
  },
  en: {
    licences: 'Claude Enterprise licences',
    cases: 'use cases identified',
    balance: 'What changed',
    before: 'When I joined',
    today: 'Today',
    opening:
      'I audited teams’ needs, set the group’s AI strategy and built its Azure foundation.',
    rows: [
      ['No AI audit or strategy', 'AI roadmap'],
      ['Entra ID only', 'Entra ID and an Azure landing zone'],
      ['No data platform', 'Microsoft Fabric'],
    ],
    audit: 'Who takes it on?',
    auditIntro:
      'I used business value and complexity to set priorities and decide who should take on each project.',
    path: 'From need to production',
    pathIntro:
      'Our goal for the finance dashboard is to check invoices as soon as they arrive instead of waiting until the day before payment.',
    steps: [
      [
        'Scope',
        'The team and I agree on the problem and the expected outcome.',
      ],
      ['Proof of concept', 'I test technical feasibility on a real task.'],
      [
        'First deployment · MVP',
        'I deploy a pilot and refine it with feedback from testers.',
      ],
      [
        'Production and adoption',
        'I roll out the tool and help the team adapt its daily workflow.',
      ],
    ],
    print:
      'I set the AI strategy based on a review of how teams worked. I built the Azure foundation beyond the existing Entra ID access, with a landing zone and a Microsoft Fabric data platform. I trained over 40 people and mentor AI Champions. With the AI team, I take complex projects from scoping to production through a proof of concept and a pilot MVP.',
    tools: [
      [
        'Finance',
        'AI team',
        'Check supplier invoices on receipt and reconcile customer payments.',
      ],
      [
        'Logistics',
        'AI Champions',
        'Track orders and estimated departure and arrival dates.',
      ],
      [
        'Freight',
        'Transport team',
        'Compare shipping rates by port before preparing a quote.',
      ],
    ],
  },
  es: {
    licences: 'licencias de Claude Enterprise',
    cases: 'casos de uso identificados',
    balance: 'El balance',
    before: 'Cuando llegué',
    today: 'Hoy',
    opening:
      'Audité las necesidades de cada área, definí la estrategia de IA y construí la base de Azure del grupo.',
    rows: [
      ['Sin auditoría ni estrategia de IA', 'Hoja de ruta de IA'],
      ['Solo Entra ID', 'Entra ID y zona de aterrizaje de Azure'],
      ['Sin plataforma de datos', 'Microsoft Fabric'],
    ],
    audit: '¿Quién se encarga?',
    auditIntro:
      'Crucé el valor de negocio y la complejidad para definir las prioridades y decidir quién se encarga.',
    path: 'De la necesidad a producción',
    pathIntro:
      'El objetivo del panel de finanzas es verificar las facturas al recibirlas, sin esperar al día anterior al pago.',
    steps: [
      [
        'Definición',
        'Con el equipo, concreto el problema y el resultado esperado.',
      ],
      [
        'Prueba de concepto',
        'Compruebo la viabilidad técnica con un caso real.',
      ],
      [
        'Primer despliegue · MVP',
        'Despliego una primera versión para un grupo piloto y la mejoro con sus comentarios.',
      ],
      [
        'Producción y adopción',
        'Pongo la herramienta en producción y adapto el proceso diario con el equipo.',
      ],
    ],
    print:
      'Definí la estrategia de IA a partir de una auditoría de las áreas y construí la base de Azure. Además de los accesos con Entra ID, el grupo cuenta con una zona de aterrizaje y una plataforma de datos en Microsoft Fabric. He formado a más de 40 personas y asesoro a los AI Champions. Con el departamento de IA, dirijo proyectos complejos desde la definición hasta producción, con una prueba de concepto y un MVP piloto.',
    tools: [
      [
        'Finanzas',
        'Departamento de IA',
        'Verificar las facturas de proveedores al recibirlas y conciliar los cobros de clientes.',
      ],
      [
        'Logística',
        'AI Champions',
        'Seguir los pedidos y las fechas previstas de salida y llegada.',
      ],
      [
        'Fletes',
        'Equipo de transporte',
        'Comparar tarifas marítimas por puerto antes de preparar una oferta.',
      ],
    ],
  },
} as const;

const licenceCount = '150';
export function licenceStat(lang: Lang): [string, string] {
  return [licenceCount, copy[lang].licences];
}
export function snetorFigures(lang: Lang): [string, string][] {
  const x = copy[lang];
  return [
    ['0 → ' + licenceCount, x.licences],
    ['≈50', x.cases],
  ];
}

export const workSections = ['balance', 'audit', 'fde'] as const;
export function overview(lang: Lang, total: number) {
  const x = copy[lang];
  const local = (en: string, es: string, fr: string) => ({ en, es, fr })[lang];
  const titles = [x.balance, x.audit, x.path];
  const leads = [x.opening, x.auditIntro, x.pathIntro];
  const topics = [
    'Snetor',
    local('AI audit', 'Auditoría de IA', 'Audit IA'),
    'Forward Deployed Engineer',
  ];
  const marks = ['snetor', 'azure', 'microsoft_fabric'];
  const table = `<table class="comparison">
 <thead><tr><th scope="col">${x.before}</th><th scope="col">${x.today}</th></tr></thead>
 <tbody>${x.rows.map(([from, to], i) => `<tr><td>${from}</td><td><div><img src="/logos/${marks[i]}.png" width="22" height="22" alt="">${to}</div></td></tr>`).join('')}</tbody></table>`;
  const process = `<ol class="delivery-path">${x.steps.map(([title, text]) => `<li><strong>${title}</strong><p>${text}</p></li>`).join('')}</ol>`;
  const views = [table, priorityMap(lang), process];
  const articles = workSections
    .map(
      (
        key,
        i,
      ) => `<article class="card feature work-report" data-case="${key}" data-reveal>
 <div class="case-meta"><span class="folio" aria-hidden="true">0${i + 1} / ${String(total).padStart(2, '0')}</span><span class="origin">${topics[i]}</span></div>
 <h3>${titles[i]}</h3>
 <p class="result">${leads[i]}</p>
 ${views[i]}</article>`,
    )
    .join('');
  return `<p class="work-print">${x.print}</p>` + articles;
}

const icons = [
  '<path d="M7 3h12l6 6v20H7zM18 3v8h7M11 14h6m-6 4h4m-3 5 3 3 6-7"/>',
  '<path d="M7 23h18a5 5 0 0 0 0-10H11a4 4 0 0 1 0-8h8"/><circle cx="23" cy="5" r="3"/><circle cx="5" cy="23" r="3"/>',
  '<path d="M3 16l13-5 13 5-4 8M7 24l-4-8M9 14V8h14v6M13 8V4h6v4M16 11v11M2 26q4-3 7 0t7 0 7 0 7 0"/>',
];

export function cockpits(lang: Lang) {
  return `<ul class="cockpits">${copy[lang].tools
    .map(
      ([name, who, what], i) => `<li>
 <svg aria-hidden="true" viewBox="0 0 32 32" stroke="currentColor" fill="none" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</svg>
 <div><strong>${name}</strong><small>${who}</small><p>${what}</p></div></li>`,
    )
    .join('')}</ul>`;
}
