export interface Day {
  date: string;
  count: number;
  /** Column in the grid, 0 = oldest week. */
  week: number;
  /** 0 = Sunday, as GitHub draws it. */
  weekday: number;
  level: 0 | 1 | 2 | 3 | 4;
}

/**
 * Expand consecutive UTC counts into a Sunday-first grid. Neither the empty
 * space preceding the first day nor future slots are data points.
 * This module is shared by the browser and the build without pulling the
 * calendar snapshot into a second bundle.
 */
export function gridDays(from: number, counts: readonly number[]): Day[] {
  const offset = new Date(from).getUTCDay();
  const active = counts.filter((n) => n > 0).sort((a, b) => a - b);
  const quartile = (p: number) => active[Math.floor(p * active.length)] ?? 0;
  const [low, median, high] = [quartile(0.25), quartile(0.5), quartile(0.75)];

  return counts.map((count, i) => ({
    date: new Date(from + i * 86_400_000).toISOString().slice(0, 10),
    count,
    week: Math.floor((offset + i) / 7),
    weekday: (offset + i) % 7,
    level:
      count === 0
        ? 0
        : count <= low
          ? 1
          : count <= median
            ? 2
            : count <= high
              ? 3
              : 4,
  }));
}
