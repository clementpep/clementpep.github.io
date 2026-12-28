import type { Lang } from '../data/briefs.ts';

const copy = {
  fr: {
    legend: 'Choisir une approche selon la valeur métier et la complexité',
    value: 'Valeur métier',
    effort: 'Complexité',
    routes: [
      [
        'Claude',
        'Besoin simple',
        'J’attribue une licence individuelle Claude et je forme la personne sur un cas concret.',
      ],
      [
        'AI Champions',
        'Complexité moyenne · Valeur moyenne à forte',
        'Je forme et j’encadre les AI Champions. En logistique, ils ont créé le cockpit de suivi des commandes.',
      ],
      [
        'Équipe IA',
        'Projet complexe · Forte valeur métier',
        'Avec le département IA, je développe le PIM aux côtés des équipes qui gèrent le catalogue.',
      ],
    ],
  },
  en: {
    legend: 'Choose an approach by business value and complexity',
    value: 'Business value',
    effort: 'Complexity',
    routes: [
      [
        'Claude',
        'Simple task',
        'I give each person a Claude licence and train them using a task from their daily work.',
      ],
      [
        'AI Champions',
        'Medium complexity · Medium to high value',
        'I train and mentor AI Champions. In logistics, they built a dashboard to track orders.',
      ],
      [
        'AI team',
        'Complex project · High business value',
        'My AI team and I build the PIM alongside the people who manage the product catalogue.',
      ],
    ],
  },
  es: {
    legend: 'Elegir un enfoque según el valor de negocio y la complejidad',
    value: 'Valor de negocio',
    effort: 'Complejidad',
    routes: [
      [
        'Claude',
        'Tarea sencilla',
        'Asigno una licencia individual de Claude y formo a cada persona con un ejemplo de su trabajo.',
      ],
      [
        'AI Champions',
        'Complejidad media · Valor medio o alto',
        'Formo y asesoro a los AI Champions. En logística, crearon un panel para seguir los pedidos.',
      ],
      [
        'Equipo de IA',
        'Proyecto complejo · Alto valor de negocio',
        'Con el departamento de IA desarrollo el PIM junto a quienes gestionan el catálogo de productos.',
      ],
    ],
  },
} as const;

// These are qualitative regions, not plotted cases or measured coordinates.
// The labels and their explanations work together even without JavaScript.
export function priorityMap(lang: Lang): string {
  const x = copy[lang];
  const choices = x.routes
    .map(([title, kind, description], i) => {
      const letter = 'ABC'[i]!;
      const id = 'snetor-route-' + letter;
      return `<input type="radio" class="visually-hidden" name="snetor-route" id="${id}" value="${letter}" aria-describedby="${id}-note"${i === 1 ? ' checked' : ''}>
    <label for="${id}"><span>${letter}</span>${title}</label>
    <p id="${id}-note"><strong>${kind}</strong>${description}</p>`;
    })
    .join('');
  return `<fieldset class="priority-map">
    <legend class="visually-hidden">${x.legend}</legend>
    <div class="priority-chart">
      <div class="priority-axes" aria-hidden="true">
        <span>${x.value}</span><span>${x.effort}</span>
      </div>
      ${choices}
    </div>
  </fieldset>`;
}
