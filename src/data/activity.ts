import { contributions } from './contributions.ts';
import { gridDays, type Day } from './grid.ts';
import type { Lang } from './briefs.ts';

export type { Day } from './grid.ts';

/**
 * Everything derived from the contribution calendar: the day grid for a range,
 * its levels, and the streaks. Pure functions, so the prerender step and the
 * browser compute exactly the same numbers from the same snapshot.
 */

const DAY_MS = 86_400_000;
const rollingLabel = {
  en: 'Last 12 months',
  es: 'Últimos 12 meses',
  fr: '12 derniers mois',
};

const toTime = (date: string): number => Date.parse(`${date}T00:00:00Z`);
const toDate = (time: number): string =>
  new Date(time).toISOString().slice(0, 10);

export interface Streak {
  length: number;
  start: string | null;
  end: string | null;
}

export interface RangeStats {
  id: string;
  label: string;
  days: Day[];
  weeks: number;
  total: number;
  active: number;
  span: number;
  best: { date: string; count: number };
  longest: Streak;
}

const startTime = toTime(contributions.start);
const counts: readonly number[] = contributions.counts;
const lastTime = startTime + (counts.length - 1) * DAY_MS;

export const today = toDate(lastTime);

function countOn(time: number): number {
  const i = Math.round((time - startTime) / DAY_MS);
  return i >= 0 && i < counts.length ? (counts[i] ?? 0) : 0;
}

function longestIn(from: number, to: number): Streak {
  let best: Streak = { length: 0, start: null, end: null };
  let run = 0;
  for (let t = from; t <= to; t += DAY_MS) {
    run = countOn(t) > 0 ? run + 1 : 0;
    if (run > best.length)
      best = {
        length: run,
        start: toDate(t - (run - 1) * DAY_MS),
        end: toDate(t),
      };
  }
  return best;
}

/** Ranges offered in the 3D map: the rolling year, then each year with real activity. */
export function rangeIds(lang: Lang = 'en'): { id: string; label: string }[] {
  const years = new Map<number, number>();
  counts.forEach((c, i) => {
    const y = new Date(startTime + i * DAY_MS).getUTCFullYear();
    years.set(y, (years.get(y) ?? 0) + c);
  });
  const list = [...years.entries()]
    .filter(([, total]) => total > 0)
    .map(([y]) => y)
    .sort((a, b) => b - a);
  return [
    { id: 'last', label: rollingLabel[lang] },
    ...list.map((y) => ({ id: String(y), label: String(y) })),
  ];
}

export function buildRange(id: string, lang: Lang = 'en'): RangeStats {
  let from: number;
  let to: number;
  let label: string;
  if (id === 'last') {
    to = lastTime;
    // Keep the 365-day window aligned with the public profile README.
    from = Math.max(startTime, to - 364 * DAY_MS);
    label = rollingLabel[lang];
  } else {
    const y = Number(id);
    if (
      !/^\d{4}$/.test(id) ||
      y < Number(contributions.start.slice(0, 4)) ||
      y > Number(today.slice(0, 4))
    ) {
      throw new RangeError('Year outside the contribution snapshot');
    }
    from = Date.UTC(y, 0, 1);
    to = Math.min(Date.UTC(y, 11, 31), lastTime);
    label = String(y);
  }

  const period = counts.slice(
    (from - startTime) / DAY_MS,
    (to - startTime) / DAY_MS + 1,
  );
  const days = gridDays(from, period);
  const best = days.reduce(
    (a, b) => (b.count > a.count ? b : a),
    days[0] ?? { date: toDate(to), count: 0 },
  );

  return {
    id,
    label,
    days,
    weeks: (days.at(-1)?.week ?? 0) + 1,
    total: days.reduce((s, d) => s + d.count, 0),
    active: days.filter((d) => d.count > 0).length,
    span: days.length,
    best: { date: best.date, count: best.count },
    longest: longestIn(from, to),
  };
}

/** The streak running today; an empty today does not break it, the day is not over. */
export function currentStreak(): Streak {
  let t = lastTime;
  if (countOn(t) === 0) t -= DAY_MS;
  const end = t;
  let length = 0;
  while (t >= startTime && countOn(t) > 0) {
    length++;
    t -= DAY_MS;
  }
  return length
    ? { length, start: toDate(t + DAY_MS), end: toDate(end) }
    : { length: 0, start: null, end: null };
}

export function longestStreak(): Streak {
  return longestIn(startTime, lastTime);
}

export function allTimeTotal(): number {
  return counts.reduce((a, b) => a + b, 0);
}

// The prerender creates one label per day. Reuse formatters for the same
// locale so that a full calendar only needs one Intl instance per format.
const dateFormats = new Map<string, Intl.DateTimeFormat>();
function dateFormat(lang: Lang, withWeekday: boolean) {
  const key = lang + (withWeekday ? '-long' : '');
  let fmt = dateFormats.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, {
      timeZone: 'UTC',
      ...(withWeekday && { weekday: 'long' }),
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    dateFormats.set(key, fmt);
  }
  return fmt;
}

export function formatDate(
  date: string,
  withWeekday = false,
  lang: Lang = 'en',
): string {
  return dateFormat(lang, withWeekday).format(toTime(date));
}

export function monthStarts(
  days: Day[],
  lang: Lang = 'en',
): { week: number; label: string }[] {
  // The leading partial month has its own label only when day 1 is in range.
  const month = new Intl.DateTimeFormat(lang, {
    month: 'short',
    timeZone: 'UTC',
  });
  return days
    .filter((d) => d.date.endsWith('-01'))
    .map(({ date, week }) => ({
      week,
      label: month.format(toTime(date)).replace(/\.$/, ''),
    }));
}

export const formatNumber = (n: number, lang: Lang = 'en'): string =>
  n.toLocaleString(lang);
