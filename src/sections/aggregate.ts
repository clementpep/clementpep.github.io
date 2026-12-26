import type { Lang } from '../data/briefs.ts';
import { buildRange, rangeIds, today } from '../data/activity.ts';

// Build-time only. End at the latest complete month so neither edge of a
// rolling period can disclose a single day when the snapshot is refreshed.
export function monthlyTotals() {
  const cutoff = new Date(today + 'T00:00:00Z');
  cutoff.setUTCDate(cutoff.getUTCDate() + 1);
  cutoff.setUTCDate(1);
  const recent = new Date(cutoff);
  recent.setUTCMonth(recent.getUTCMonth() - 12);
  const currentYear = cutoff.getUTCFullYear();
  const end = cutoff.toISOString().slice(0, 7);
  const start = recent.toISOString().slice(0, 7);
  const options = rangeIds();
  const years = new Set([
    currentYear - 1,
    currentYear,
    ...options.filter((o) => o.id !== 'last').map((o) => Number(o.id)),
  ]);
  const months = new Map<string, number>();
  for (const year of [...years].sort((a, b) => a - b)) {
    for (const { date, count } of buildRange(String(year)).days) {
      const key = date.slice(0, 7);
      if (key >= end) break;
      months.set(key, (months.get(key) ?? 0) + count);
    }
  }

  return options
    .map(({ id, label }) => {
      const period = [...months]
        .filter(([key]) =>
          id === 'last' ? key >= start : key.startsWith(id + '-'),
        )
        .map(([key, count]) => ({
          date: new Date(key + '-01T00:00:00Z'),
          count,
        }));
      return {
        id,
        label,
        period,
        total: period.reduce((sum, m) => sum + m.count, 0),
      };
    })
    .filter(({ period }) => period.length > 0);
}

type Period = ReturnType<typeof monthlyTotals>[number];

export function activitySummary(lang: Lang = 'en') {
  const ranges = monthlyTotals();
  const es = lang === 'es';
  const fr = lang === 'fr';
  const compact = new Intl.DateTimeFormat(lang, {
    month: 'short',
    timeZone: 'UTC',
  });
  const full = new Intl.DateTimeFormat(lang, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const format = new Intl.NumberFormat(lang);
  const title = fr
    ? 'Contributions mensuelles'
    : es
      ? 'Contribuciones mensuales'
      : 'Monthly contributions';
  const plural = es ? 'contribuciones' : 'contributions';
  // The three-letter prefix of juin and juillet would be the same.
  const short = (d: Date) => {
    if (fr && d.getUTCMonth() === 5) return 'juin';
    if (fr && d.getUTCMonth() === 6) return 'juil';
    if (fr && d.getUTCMonth() === 7) return 'août';
    return compact.format(d).slice(0, 3);
  };
  const span = (d: Date) => short(d) + ' ' + d.getUTCFullYear();

  function chart({ id, total, period }: Period) {
    const first = period[0]!.date;
    const last = period.at(-1)!.date;
    const dates =
      first === last ? span(first) : span(first) + ' – ' + span(last);
    const peak = Math.max(...period.map((m) => m.count));
    const busiest = period.findIndex((m) => m.count === peak);
    const bars = period
      .map(({ date, count }, index) => {
        const height = peak ? Math.round((count / peak) * 10000) / 100 : 0;
        const unit =
          count === 1 || (fr && count === 0)
            ? es
              ? 'contribución'
              : 'contribution'
            : plural;
        const label =
          full.format(date) + ', ' + format.format(count) + ' ' + unit;
        return `<li style="--col:${index}" data-month="${span(date)}" data-amount="${count}" title="${label}">
        ${count ? `<div class="prism" style="height:${height}%"><i></i><i></i><i></i></div>` : ''}
        <small aria-hidden="true">${short(date)}</small>
        <span class="visually-hidden">${label}</span>
      </li>`;
      })
      .join('');

    return `<figure class="annual" id="period-${id}" ${id === 'last' ? '' : 'hidden'}>
      <figcaption><strong data-stat="total">${format.format(total)}</strong><span>${plural}<br>${dates}</span></figcaption>
      <div class="monthly-bars" style="--slots:${period.length}">
        <ol role="list" aria-label="${title}">${bars}</ol>
        <input type="range" min="0" max="${period.length - 1}" value="${busiest}" hidden aria-label="${title}">
        <div class="month-reading" aria-hidden="true"></div>
      </div>
    </figure>`;
  }
  const buttons = ranges
    .map(({ id, label, total }) => {
      const name =
        id === 'last' && fr
          ? '12 mois'
          : es && id === 'last'
            ? '12 meses'
            : label;
      return `<button type="button" data-range="${id}" aria-controls="period-${id}" aria-pressed="${id === 'last'}" aria-label="${name} · ${format.format(total)} ${plural}">${name}</button>`;
    })
    .join('');
  return `<div class="activity" data-reveal>
    <div class="activity__ranges" role="group" aria-label="${fr ? 'Période' : es ? 'Periodo' : 'Period shown'}">${buttons}</div>
    <div class="activity-summary">${ranges.map(chart).join('')}</div>
  </div>`;
}
