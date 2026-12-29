import type { Day } from '../data/grid.ts';
import type { Lang } from '../data/briefs.ts';

const translations = {
  fr: {
    title: 'Contributions par jour',
    range: 'Période',
    last: '12 mois',
    rolling: '12 derniers mois',
    active: 'jours actifs',
    streak: 'jours de suite',
    less: 'Moins',
    more: 'Plus',
    prev: 'Jour précédent',
    next: 'Jour suivant',
    reset: 'Recentrer la carte',
    expand: 'Agrandir la carte',
    close: 'Fermer',
    rotate: 'Glisser pour tourner',
    use: 'Faites glisser la carte pour la tourner. Touchez une colonne ou utilisez les flèches pour changer de jour. Maj et les flèches font pivoter la carte.',
    unit: 'contribution',
    plural: 'contributions',
  },
  en: {
    title: 'Daily contributions',
    range: 'Period',
    last: '12 mo',
    rolling: 'Last 12 months',
    active: 'active days',
    streak: 'days in a row',
    less: 'Less',
    more: 'More',
    prev: 'Previous day',
    next: 'Next day',
    reset: 'Reset view',
    expand: 'Enlarge map',
    close: 'Close',
    rotate: 'Drag to rotate',
    use: 'Drag to rotate the map. Tap a column or use the arrow keys to select a day. Shift and the arrows rotate the map.',
    unit: 'contribution',
    plural: 'contributions',
  },
  es: {
    title: 'Contribuciones diarias',
    range: 'Periodo',
    last: '12 meses',
    rolling: 'Últimos 12 meses',
    active: 'días activos',
    streak: 'días seguidos',
    less: 'Menos',
    more: 'Más',
    prev: 'Día anterior',
    next: 'Día siguiente',
    reset: 'Restablecer vista',
    expand: 'Ampliar mapa',
    close: 'Cerrar',
    rotate: 'Arrastra para girar',
    use: 'Arrastra el mapa para girarlo. Toca una columna o usa las flechas para cambiar de día. Mayús y las flechas giran el mapa.',
    unit: 'contribución',
    plural: 'contribuciones',
  },
};

export function dayCopy(lang: Lang) {
  const x = translations[lang];
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...options });
  const compact = format({ day: 'numeric', month: 'short', year: 'numeric' });
  const full = format({
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const months = format({ month: 'short' });
  const number = new Intl.NumberFormat(lang, { useGrouping: true });
  const unit = (n: number) =>
    n === 1 || (lang === 'fr' && n === 0) ? x.unit : x.plural;
  const amount = (n: number) => number.format(n) + ' ' + unit(n);
  const date = (d: Day) => compact.format(new Date(d.date));
  const describe = (d: Day) =>
    full.format(new Date(d.date)) + ', ' + amount(d.count);
  const month = (d: Day) => months.format(new Date(d.date)).replace(/\.$/, '');
  return { ...x, number, unit, date, describe, amount, month };
}

export type DayCopy = ReturnType<typeof dayCopy>;

// The very same grid is available before hydration and after WebGL context loss.
export function renderFlatCalendar(days: Day[], copy: DayCopy): string {
  const width = (days.at(-1)!.week + 1) * 12;
  const cells = days
    .map(
      (d) =>
        `<rect x="${d.week * 12}" y="${d.weekday * 12}" width="10.5" height="10.5" rx="2" class="lvl-${d.level}"><title>${copy.describe(d)}</title></rect>`,
    )
    .join('');
  return `<svg viewBox="0 0 ${width} 84" width="${width}" height="84" role="img" aria-label="${copy.title}">${cells}</svg>`;
}
