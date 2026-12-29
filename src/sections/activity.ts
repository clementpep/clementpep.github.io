import type { Lang } from '../data/briefs.ts';
import { buildRange, currentStreak, rangeIds } from '../data/activity.ts';
import { dayCopy, renderFlatCalendar } from '../activity/calendar.ts';

const glyph = (d: string) =>
  `<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

export function activitySummary(lang: Lang = 'en') {
  const x = dayCopy(lang);
  const ranges = rangeIds().map(({ id }) => buildRange(id));
  const first = ranges[0]!;
  const running = currentStreak().length;
  // Only public counts and the first UTC midnight. The HTML, browser and
  // offline export all read one snapshot, even during a nightly update.
  const buttons = ranges
    .map(({ id, days, total, longest, active }) => {
      const rolling = id === 'last';
      const name = rolling ? x.last : id;
      const streak = rolling ? running : longest.length;
      return `<button type="button" aria-controls="daily-chart" data-range="${id}" data-start="${Date.parse(days[0]!.date)}" data-counts="${days.map((d) => d.count).join(',')}" data-streak="${streak}" data-active-days="${active}" aria-pressed="${rolling}" aria-label="${rolling ? x.rolling : name} · ${x.amount(total)}">${name}</button>`;
    })
    .join('');
  const peak = first.days.findIndex((d) => d.date === first.best.date);
  const best = first.days[peak]!;
  return `<div class="activity" data-reveal>
    <div class="activity__ranges" role="group" aria-label="${x.range}">${buttons}</div>
    <figure class="annual" id="daily-chart" aria-labelledby="daily-title">
      <figcaption>
        <div>
          <div class="sky-total"><strong data-stat="total">${x.number.format(first.total)}</strong> <span data-stat="unit">${x.plural}</span></div>
          <div class="sky-stats" data-stat="stats">${first.active} ${x.active}${running > 1 ? ' · ' + running + ' ' + x.streak : ''}</div>
        </div>
        <div class="sky-actions">
          <div class="sky-ramp" aria-hidden="true">${x.less}<i></i><i></i><i></i><i></i><i></i>${x.more}</div>
          <div class="sky-tools" hidden>
            <button type="button" data-reset title="${x.reset}" aria-label="${x.reset}">${glyph('M4 10a8 8 0 1 1 2 7M4 4v6h6')}</button>
            <button type="button" data-expand title="${x.expand}" aria-label="${x.expand}">${glyph('M4 9V4h5M4 4l6 6M15 20h5v-5M20 20l-6-6')}${glyph('M6 6l12 12M6 18 18 6')}</button>
          </div>
        </div>
      </figcaption>
      <div class="activity__stage">
        <div class="activity__poster">${renderFlatCalendar(first.days, x)}</div>
        <canvas class="activity__canvas" aria-hidden="true"></canvas>
        <div class="activity__months" aria-hidden="true"></div>
        <span data-pin hidden aria-hidden="true"><span class="sky-tip"><span></span><strong></strong></span></span>
      </div>
      <span class="visually-hidden" id="daily-title">${x.title}</span>
      <span class="visually-hidden" id="sky-help">${x.use}</span>
      <div class="sky-scrub" hidden>
        <button type="button" data-step="-1" aria-label="${x.prev}">${glyph('M15 5l-7 7 7 7')}</button>
        <div class="sky-track">
          <div class="day-reading" aria-hidden="true"><span>${x.date(best)}</span><strong>${x.amount(best.count)}</strong></div>
          <div class="sky-bounds" aria-hidden="true"><span></span><span></span></div>
          <input type="range" min="0" max="${first.days.length - 1}" value="${peak}" aria-label="${x.title}" aria-valuetext="${x.describe(best)}" aria-describedby="sky-help">
        </div>
        <button type="button" data-step="1" aria-label="${x.next}">${glyph('M9 5l7 7-7 7')}</button>
        <span class="visually-hidden" role="status"></span>
      </div>
      <div class="sky-caption" aria-hidden="true">${glyph('M8 7l-4 3 4 3M5 10c6-3 16-1 16 3 0 3-6 4-11 3')}${x.rotate}</div>
    </figure>
  </div>
  <dialog class="sky-space" aria-label="${x.title}"></dialog>`;
}
