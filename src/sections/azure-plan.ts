import type { Lang } from '../data/briefs.ts';

// Axonometric drawings. The same planes form a network, a test pipeline
// and an application. All ports and routes are schematic.
const slab = (x: number, y: number, w: number, h: number) =>
  `<g transform="translate(${x} ${y})">
    <path fill="#102535" d="M-${w} 0l${w} -${w / 2} ${w} ${w / 2}v${h}l-${w} ${w / 2} -${w} -${w / 2}Z"/>
    <path fill="currentColor" fill-opacity=".12" d="M-${w} 0l${w} -${w / 2} ${w} ${w / 2} -${w} ${w / 2}Z"/>
    <path d="M0 ${w / 2}v${h}"/>
  </g>`;

const network =
  '<path d="M60 26v14l-20 10v9m20-19 20 10v9" stroke-dasharray="3 3"/>' +
  slab(60, 18, 16, 11) +
  slab(40, 52, 16, 11) +
  slab(80, 52, 16, 11);
const stack =
  slab(60, 54, 30, 6) +
  slab(60, 38, 30, 6) +
  slab(60, 22, 30, 6) +
  '<path d="M40 23l20-10 20 10m-40 8v22m40-22v22" stroke-dasharray="2 3"/>';
const cube =
  slab(60, 25, 30, 34) +
  '<path d="M37 37l16 8m-16-2 16 8m-16-2 16 8m14-12 16-8m-16 14 16-8m-16 14 16-8"/>';
const sheet =
  '<path fill="currentColor" fill-opacity=".08" d="M39 31l33-17 10 5v38L39 79Zm33-17v10l10-5"/>' +
  '<path stroke-width="2" d="M46 39l16-8m-11 13 17-8m-17 16 23-11M46 62l10-5m-5 10 14-7"/>';
const check = `<path d="M29 36H55Q64 36 64 25T74 14H83M38 40v18q0 11 11 11h34"/>
  <g fill="#102535"><circle cx="29" cy="36" r="5"/><circle cx="85" cy="14" r="5"/>
  <circle cx="85" cy="69" r="5"/><circle cx="71" cy="45" r="15"/></g>
  <path d="M64 45l5 5 10-11" stroke-width="2.5"/>`;
const token = `<circle cx="60" cy="43" r="32" stroke-dasharray="2 4"/>
  <path fill="currentColor" fill-opacity=".1" d="M60 18l22 10v14Q82 59 60 70Q38 59 38 42V28Z"/>
  <circle cx="60" cy="39" r="7"/><path d="M60 46v8" stroke-width="2.5"/>`;
const code = `<rect x="28" y="18" width="64" height="52" rx="6" fill="#102535"/>
  <path d="M28 30h64M51 40l-9 9 9 9m18-18 9 9-9 9M63 37l-6 24" stroke-width="2"/>
  <path d="M34 24h3m4 0h3m4 0h3"/>`;

type Component = [
  drawing: string,
  label: string | Record<Lang, string>,
  en: string,
  es: string,
  fr: string,
];
const plans: Record<string, Component[]> = {
  'landing-zone': [
    [
      stack,
      'Terraform',
      'Terraform lists which resources will change before deployment.',
      'Terraform muestra qué recursos van a cambiar antes del despliegue.',
      'Terraform liste les ressources à modifier avant le déploiement.',
    ],
    [
      token,
      'Entra ID',
      'Each application has its own managed identity.',
      'Cada aplicación tiene su propia identidad administrada.',
      'Chaque application possède sa propre identité managée.',
    ],
    [
      network,
      'Azure',
      'A private network connects the apps to their database.',
      'La red privada conecta las aplicaciones con su base de datos.',
      'Le réseau privé relie les applications à leur base de données.',
    ],
  ],
  'ci-cd': [
    [
      sheet,
      'GitHub',
      'The team reviews each change in a pull request.',
      'El equipo revisa cada cambio en una pull request.',
      'L’équipe examine chaque modification dans une pull request.',
    ],
    [
      check,
      { en: 'Checks', es: 'Controles', fr: 'Contrôles' },
      'GitHub Actions runs security checks and backend and frontend tests.',
      'GitHub Actions verifica la seguridad y prueba el backend y el frontend.',
      'GitHub Actions vérifie la sécurité et teste le backend et le frontend.',
    ],
    [
      cube,
      'Azure',
      'GitHub Actions gets temporary access to Azure via OIDC for deployment.',
      'GitHub Actions usa OIDC para obtener acceso temporal a Azure durante el despliegue.',
      'Avec OIDC, GitHub Actions obtient un accès temporaire à Azure pour déployer.',
    ],
  ],
  'claude-code': [
    [
      sheet,
      { en: 'Task', es: 'Necesidad', fr: 'Besoin' },
      'The team describes the task it wants to automate.',
      'El equipo describe la tarea que quiere automatizar.',
      'L’équipe décrit la tâche qu’elle souhaite automatiser.',
    ],
    [
      code,
      'Claude Code',
      'The team builds the interface and backend with Claude Code.',
      'El equipo desarrolla la interfaz y el backend con Claude Code.',
      'Avec Claude Code, l’équipe développe l’interface et le backend.',
    ],
    [
      cube,
      { en: 'Application', es: 'Aplicación', fr: 'Application' },
      'The application goes through the same checks before deployment to Azure.',
      'La aplicación pasa los mismos controles antes del despliegue en Azure.',
      'L’application passe les mêmes contrôles avant son déploiement sur Azure.',
    ],
  ],
};

export function azurePlan(key: string, lang: Lang): string {
  const nodes = plans[key];
  if (!nodes) return '';
  const pick = (en: string, es: string, fr: string) => ({ en, es, fr })[lang];
  const legend = pick(
    'Explore the components',
    'Explorar los componentes',
    'Explorer les composants',
  );
  const controls = nodes
    .map(([art, name, en, es, fr], i) => {
      const id = `azure-${key}-${i}`;
      const label = typeof name === 'string' ? name : name[lang];
      return `<input type="radio" name="azure-${key}" value="${i}" id="${id}" aria-describedby="${id}-note"${i === 1 ? ' checked' : ''}>
    <label for="${id}"><svg aria-hidden="true" viewBox="0 0 120 88" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">
      ${i > 0 ? '<path class="wire" d="M0 44h19m-5-4 5 4-5 4"/>' : ''}
      ${i < 2 ? '<path class="wire" d="M100 44h20"/>' : ''}
      <g class="part">${art}</g></svg><span>${label}</span></label>
    <p id="${id}-note">${pick(en, es, fr)}</p>`;
    })
    .join('');
  return `<fieldset class="azure-plan">
    <legend>${legend}</legend><div class="azure-choices">${controls}</div>
  </fieldset>`;
}

// Native controls stay interactive without scripts. Restore only the chosen
// component when the translated reader replaces an entire section.
export function installAzurePlan() {
  const selected = new Map<string, string>();
  document.addEventListener('change', ({ target }) => {
    if (target instanceof HTMLInputElement && target.closest('.azure-plan'))
      selected.set(target.name, target.value);
  });
  document.addEventListener('portfolio:language', () => {
    for (const input of document.querySelectorAll<HTMLInputElement>(
      '.azure-plan input',
    ))
      if (selected.get(input.name) === input.value) input.checked = true;
  });
}
