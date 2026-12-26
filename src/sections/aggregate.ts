import { buildRange, formatNumber, rangeIds, today } from '../data/activity.ts';

// Build-time only. End at the latest complete month so neither edge of a
// rolling period can disclose a single day when the snapshot is refreshed.
const monthName = new Intl.DateTimeFormat('en', {
  month: 'short',
  timeZone: 'UTC',
});
const peakName = new Intl.DateTimeFormat('en', {
  month: 'long',
  timeZone: 'UTC',
});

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

function chart({
  id,
  total,
  period,
}: ReturnType<typeof monthlyTotals>[number]) {
  const first = period[0]!.date;
  const last = period.at(-1)!.date;
  const span = (d: Date) => monthName.format(d) + ' ' + d.getUTCFullYear();
  const dates = first === last ? span(first) : span(first) + ' – ' + span(last);
  const peak = Math.max(...period.map((m) => m.count));
  const peaks = period
    .filter((m) => m.count === peak)
    .map((m) => peakName.format(m.date));
  const bars = period
    .map(({ date, count }) => {
      const height = peak ? Math.round((count / peak) * 100) : 0;
      return `<span><i style="height:${height}%"></i><small>${monthName.format(date)}</small></span>`;
    })
    .join('');

  return `<figure class="annual" id="period-${id}" ${id === 'last' ? '' : 'hidden'}>
    <figcaption><strong data-stat="total">${formatNumber(total)}</strong><span>contributions<br>${dates}</span></figcaption>
    <div class="monthly-bars" role="img" aria-label="Monthly contributions, relative to the busiest month. ${peak ? 'Peak in ' + peaks.join(', ') + '.' : 'No activity.'}">${bars}</div>
  </figure>`;
}

export function activitySummary() {
  const ranges = monthlyTotals();
  const buttons = ranges
    .map(
      ({ id, label }) =>
        `<button type="button" data-range="${id}" aria-controls="period-${id}" aria-pressed="${id === 'last'}">${label}</button>`,
    )
    .join('');
  return `<div class="activity" data-reveal>
    <div class="activity__ranges" role="group" aria-label="Period shown">${buttons}</div>
    <div class="activity-summary" aria-live="polite" aria-atomic="true">${ranges.map(chart).join('')}</div>
  </div>`;
}
