import test from 'node:test';
import assert from 'node:assert/strict';
import { collectCalendar } from './fetch-contributions.mjs';
import { contributions } from '../src/data/contributions.ts';
import { gridDays } from '../src/data/grid.ts';
import {
  allTimeTotal,
  buildRange,
  currentStreak,
  formatDate,
  monthStarts,
  rangeIds,
  today,
} from '../src/data/activity.ts';

const dayMs = 86_400_000;

test('UTC cells cross leap day and Saturday without inventing edge days', () => {
  const values = Object.freeze([1, 0, 7, 9, 3]);
  const days = gridDays(Date.UTC(2024, 1, 28), values);
  assert.deepEqual(
    days.map(({ date, week, weekday, count }) => [date, week, weekday, count]),
    [
      ['2024-02-28', 0, 3, 1],
      ['2024-02-29', 0, 4, 0],
      ['2024-03-01', 0, 5, 7],
      ['2024-03-02', 0, 6, 9],
      ['2024-03-03', 1, 0, 3],
    ],
  );
  assert.equal(days[1].level, 0);
  assert.deepEqual(gridDays(Date.UTC(2024, 0, 1), []), []);
});

test('one slot per UTC date, even for an all-zero year or a 54-week grid', () => {
  // 2000 was a leap year starting on a Saturday.
  const days = gridDays(Date.UTC(2000, 0, 1), Array(366).fill(0));
  assert.equal(days.length, 366);
  assert.ok(days.every((d) => d.level === 0));
  assert.deepEqual(days.at(-1), {
    date: '2000-12-31',
    week: 53,
    weekday: 0,
    level: 0,
    count: 0,
  });
});

test('activity levels use the quartiles of positive counts only', () => {
  const values = [8, 1, 0, 0, 3, 4, 5, 6, 0, 0, 7, 2];
  const cells = gridDays(Date.UTC(2026, 0, 1), values);
  assert.deepEqual(
    cells.map((c) => c.level),
    [4, 1, 0, 0, 1, 2, 2, 3, 0, 0, 3, 1],
  );
  assert.deepEqual(
    cells.map((c) => c.count),
    values,
  );
});

test('calendar years include every active year, even years with one contribution', () => {
  const first = Number(contributions.start.slice(0, 4));
  const last = Number(today.slice(0, 4));
  const active = [];
  let i = 0;
  let total = 0;
  for (let year = first; year <= last; year++) {
    const range = buildRange(String(year));
    assert.equal(range.days[0].date, year + '-01-01');
    assert.equal(
      range.days.at(-1).date,
      year === last ? today : year + '-12-31',
    );
    for (const day of range.days) {
      const expected = new Date(Date.parse(contributions.start) + i * dayMs);
      assert.equal(day.date, expected.toISOString().slice(0, 10));
      assert.equal(day.weekday, expected.getUTCDay());
      assert.equal(day.count, contributions.counts[i++]);
    }
    if (range.total) active.unshift(String(year));
    total += range.total;
  }
  assert.equal(i, contributions.counts.length);
  assert.equal(total, allTimeTotal());
  assert.deepEqual(
    rangeIds().map(({ id }) => id),
    ['last', ...active],
  );
  assert.throws(() => buildRange(String(last + 1)), RangeError);
});

test('rolling year ends on the last actual observation and includes the partial month', () => {
  const range = buildRange('last');
  const raw = contributions.counts.slice(-365);
  assert.equal(today, contributions.generatedAt.slice(0, 10));
  assert.equal(range.days.at(-1).date, today);
  assert.equal(range.span, raw.length);
  assert.deepEqual(
    range.days.map((d) => d.count),
    raw,
  );
  assert.equal(range.active, raw.filter(Boolean).length);
  assert.equal(
    range.total,
    raw.reduce((a, b) => a + b, 0),
  );
  assert.equal(range.best.count, Math.max(...raw));
  const tail = [...contributions.counts].reverse();
  if (tail[0] === 0) tail.shift();
  const firstZero = tail.indexOf(0);
  assert.equal(currentStreak().length, firstZero < 0 ? tail.length : firstZero);
});

test('prerendered dates and labels share a locale and do not shift by timezone', () => {
  const days = gridDays(Date.UTC(2026, 0, 1), Array(365).fill(1));
  for (const [lang, word] of [
    ['fr', 'samedi'],
    ['es', 'sábado'],
    ['en', 'Saturday'],
  ]) {
    assert.ok(formatDate('2026-12-26', true, lang).startsWith(word));
    assert.equal(rangeIds(lang)[0].label, buildRange('last', lang).label);
    assert.equal(monthStarts(days, lang).length, 12);
  }
  assert.deepEqual(
    monthStarts(days, 'fr')
      .slice(5, 7)
      .map((m) => m.label),
    ['juin', 'juil'],
  );
});

function result(days) {
  return {
    createdAt: '2024-01-01',
    contributionsCollection: {
      contributionCalendar: { weeks: [{ contributionDays: days }] },
    },
  };
}

test('nightly refresh reads each year once and excludes neighboring week padding', async () => {
  const calls = [];
  const now = new Date('2025-01-02T00:01:02.000Z');
  const snapshot = await collectCalendar('clementpep', now, ({ from, to }) => {
    calls.push([from, to]);
    const days = [];
    for (
      let t = Date.parse(from) - dayMs;
      t <= Date.parse(to) + dayMs;
      t += dayMs
    ) {
      const date = new Date(t).toISOString().slice(0, 10);
      days.push({
        date,
        contributionCount:
          date === '2024-02-29' ? 7 : date === '2025-01-02' ? 3 : 0,
      });
    }
    return result(days);
  });
  assert.deepEqual(calls, [
    ['2025-01-01T00:00:00.000Z', now.toISOString()],
    ['2024-01-01T00:00:00.000Z', '2024-12-31T23:59:59.000Z'],
  ]);
  assert.equal(snapshot.start, '2024-01-01');
  assert.equal(snapshot.counts.length, 368);
  assert.equal(snapshot.counts[59], 7);
  assert.equal(snapshot.counts.at(-1), 3);
});

test('a missing, duplicate or invalid count aborts the refresh instead of becoming a zero', async () => {
  const now = new Date('2024-01-01T00:05:00Z');
  for (const values of [[], [0, 0], [null], ['2'], [-1], [1.5]]) {
    await assert.rejects(
      collectCalendar('clementpep', now, () =>
        result(
          values.map((n) => ({ date: '2024-01-01', contributionCount: n })),
        ),
      ),
      /2024-01-01/,
    );
  }
});

import {
  city,
  home,
  projectCity,
  top,
  GROW,
  WAVE,
} from '../src/activity/projection.ts';

test('daily skyline stays in frame on both axes at every orbit and aspect ratio', () => {
  const range = buildRange('last');
  const cells = city(range.days);
  for (const [w, h] of [
    [270, 127],
    [322, 530],
    [920, 396],
    [712, 160],
  ]) {
    for (let i = 0; i < 32; i++) {
      const view = {
        ...home(),
        yaw: (Math.PI * i) / 16,
        pitch: [0.09, 0.57, 1, Math.PI / 2][i % 4],
      };
      const cam = projectCity(cells, range.weeks, w, h, view);
      for (const cell of cells) {
        for (const y of [0, cell.height]) {
          const p = cam.screen(cell.x, y, cell.z);
          assert.ok(p.x > 0 && p.x < w && p.y > 0 && p.y < h);
        }
      }
    }
  }
});

test('top view selects every single day, including zeros, at any yaw', () => {
  const range = buildRange('2024');
  const cells = city(range.days);
  for (const yaw of [0, Math.PI / 2, 1.35, -1.7]) {
    const cam = projectCity(cells, range.weeks, 330, 510, {
      ...home(),
      pitch: Math.PI / 2,
      yaw,
    });
    for (const [i, c] of cells.entries()) {
      const p = cam.screen(c.x, c.height, c.z);
      assert.equal(cam.pick(p.x, p.y, GROW + WAVE), i);
    }
    assert.equal(cam.pick(0, 0, GROW + WAVE), -1);
  }
});

test('picking follows growth and resolves the nearest face through an occlusion', () => {
  const cells = [
    { x: 0, z: -1, height: 6, delay: 0 },
    { x: 0, z: 1, height: 5, delay: 0.9 },
  ];
  const cam = projectCity(cells, 1, 510, 330, {
    ...home(),
    yaw: 0,
    pitch: 0.23,
  });
  const p = cam.screen(0, 3, -1);
  assert.equal(top(cells[1], 0), 0.04);
  assert.equal(cam.pick(p.x, p.y, 0), -1);
  assert.equal(cam.pick(p.x, p.y, 0.75), 0);
  assert.equal(cam.pick(p.x, p.y, 2), 1);
});
