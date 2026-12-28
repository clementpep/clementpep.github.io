import type { Lang } from '../data/briefs.ts';

const examples = {
  fr: {
    label: 'Exemple fictif',
    request: 'Message dans Claude',
    change: 'Sur cette fiche, remplace « en vrac » par « en sacs ».',
    field: 'Conditionnement',
    from: 'En vrac',
    to: 'En sacs',
    ticket: 'Bug signalé par une équipe',
    problem: 'Quand je reviens à la liste, le filtre « en sacs » a disparu.',
    after: 'Après correction',
    outcome: 'Le filtre reste actif',
  },
  en: {
    label: 'Fictional example',
    request: 'Message in Claude',
    change: 'Change the packaging on this product from bulk to bags.',
    field: 'Packaging',
    from: 'Bulk',
    to: 'Bags',
    ticket: 'Bug report',
    problem: 'When I go back to the list, the “Bags” filter is gone.',
    after: 'After the fix',
    outcome: 'The filter stays on',
  },
  es: {
    label: 'Ejemplo ficticio',
    request: 'Mensaje en Claude',
    change: 'En esta ficha, cambia «a granel» por «en sacos».',
    field: 'Presentación',
    from: 'A granel',
    to: 'En sacos',
    ticket: 'Error notificado por el equipo',
    problem: 'Al volver a la lista, desaparece el filtro «en sacos».',
    after: 'Tras la corrección',
    outcome: 'Se conserva el filtro',
  },
};

// These are paired illustrative scenarios, never production data or quotes.
export function catalogueExample(key: string, lang: Lang) {
  const x = examples[lang];
  const edit = key === 'pim';
  if (!edit && key !== 'pim-agents') return '';
  const effect = edit
    ? `<del>${x.from}</del><span aria-hidden="true"> → </span>${x.to}`
    : x.outcome;
  return `<aside class="sample" aria-label="${x.label} · ${edit ? x.request : x.ticket}">
    <div><span>${edit ? x.request : x.ticket}</span><span>${x.label}</span></div>
    <p>${edit ? x.change : x.problem}</p>
    <div><span>${edit ? x.field : x.after}</span><strong>${effect}</strong></div>
  </aside>`;
}
