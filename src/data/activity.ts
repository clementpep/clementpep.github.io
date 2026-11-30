import { contributions } from './contributions.ts';

/**
 * Everything derived from the contribution calendar: the day grid for a range,
 * its levels, and the streaks. Pure functions, so the prerender step and the
 * browser compute exactly the same numbers from the same snapshot.
 */

const DAY_MS = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const toTime = (date: string): number => Date.parse(`${date}T00:00:00Z`);
const toDate = (time: number): string => new Date(time).toISOString().slice(0, 10);

export interface Day {
  date: string;
  count: number;
  /** Column in the grid, 0 = oldest week. */
  week: number;
  /** 0 = Sunday, as GitHub draws it. */
  weekday: number;
  level: 0 | 1 | 2 | 3 | 4;
}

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
    if (run > best.length) best = { length: run, start: toDate(t - (run - 1) * DAY_MS), end: toDate(t) };
  }
  return best;
}

/** Ranges offered in the 3D map: the rolling year, then each year with real activity. */
export function rangeIds(): { id: string; label: string }[] {
  const years = new Map<number, number>();
  counts.forEach((c, i) => {
    const y = new Date(startTime + i * DAY_MS).getUTCFullYear();
    years.set(y, (years.get(y) ?? 0) + c);
  });
  const list = [...years.entries()]
    .filter(([, total]) => total >= 10)
    .map(([y]) => y)
    .sort((a, b) => b - a);
  return [{ id: 'last', label: 'Last 12 months' }, ...list.map((y) => ({ id: String(y), label: String(y) }))];
}

export function buildRange(id: string): RangeStats {
  let from: number;
  let to: number;
  let label: string;
  if (id === 'last') {
    to = lastTime;
    from = to - 364 * DAY_MS;
    label = 'Last 12 months';
  } else {
    const y = Number(id);
    from = Date.UTC(y, 0, 1);
    to = Math.min(Date.UTC(y, 11, 31), lastTime);
    label = String(y);
  }

  // Grid columns start on the Sunday on or before the first day.
  const gridStart = from - new Date(from).getUTCDay() * DAY_MS;
  const days: Day[] = [];
  for (let t = from; t <= to; t += DAY_MS) {
    const offset = Math.round((t - gridStart) / DAY_MS);
    days.push({ date: toDate(t), count: countOn(t), week: Math.floor(offset / 7), weekday: offset % 7, level: 0 });
  }

  // Levels as GitHub sets them: quartiles of the non-zero days in view.
  const nonZero = days
    .map((d) => d.count)
    .filter((c) => c > 0)
    .sort((a, b) => a - b);
  const q = (p: number): number => nonZero[Math.min(nonZero.length - 1, Math.floor(p * nonZero.length))] ?? 1;
  const [c1, c2, c3] = [q(0.25), q(0.5), q(0.75)];
  for (const d of days) d.level = d.count === 0 ? 0 : d.count <= c1 ? 1 : d.count <= c2 ? 2 : d.count <= c3 ? 3 : 4;

  const best = days.reduce((a, b) => (b.count > a.count ? b : a), days[0] ?? { date: toDate(to), count: 0 });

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
  return length ? { length, start: toDate(t + DAY_MS), end: toDate(end) } : { length: 0, start: null, end: null };
}

export function longestStreak(): Streak {
  return longestIn(startTime, lastTime);
}

export function allTimeTotal(): number {
  return counts.reduce((a, b) => a + b, 0);
}

export function formatDate(date: string, withWeekday = false): string {
  const d = new Date(toTime(date));
  const base = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return withWeekday ? `${WEEKDAYS[d.getUTCDay()]} ${base}` : base;
}

export function monthStarts(days: Day[]): { week: number; label: string }[] {
  const out: { week: number; label: string }[] = [];
  let last = -1;
  for (const d of days) {
    const m = new Date(toTime(d.date)).getUTCMonth();
    if (m !== last && Number(d.date.slice(8)) <= 7) {
      if (!out.some((o) => o.week === d.week)) out.push({ week: d.week, label: MONTHS[m] ?? '' });
    }
    last = m;
  }
  return out;
}

export const formatNumber = (n: number): string => n.toLocaleString('en-US');
