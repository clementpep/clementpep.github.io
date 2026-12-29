import type { Day } from '../data/grid.ts';

export const FOOTPRINT = 0.91;
export const WAVE = 0.88;
export const GROW = 0.68;
export const home = () => ({ yaw: 0.52, pitch: 0.57, zoom: 1, cx: 0, cy: 0 });
export type View = ReturnType<typeof home>;
export type Cell = { x: number; z: number; height: number; delay: number };

export function city(days: Day[]): Cell[] {
  const max = Math.max(1, ...days.map((d) => d.count));
  const weeks = days.at(-1)!.week + 1;
  const height = Math.min(9, Math.max(3, weeks * 0.45));
  return days.map((d) => ({
    x: d.week - (weeks - 1) / 2,
    z: d.weekday - 3,
    height: d.count === 0 ? 0.1 : 0.25 + height * Math.sqrt(d.count / max),
    delay: ((d.week + d.weekday) / (weeks + 6)) * WAVE,
  }));
}

// Match the shader at the last displayed frame, including the opening ripple.
export function top(c: Cell, t: number) {
  const v = Math.min(1, Math.max(0, (t - c.delay) / GROW));
  return Math.max(0.04, c.height * (1 - (1 - v) ** 4));
}

/** Orthographic orbit. Fit the actual skyline, including sparse years. The
 * same three camera axes drive projection, labels and frontmost ray hits. */
export function projectCity(
  cells: Cell[],
  weeks: number,
  width: number,
  height: number,
  view: View,
) {
  const { yaw, pitch, zoom, cx, cy } = view;
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    u = Math.sin(pitch),
    v = Math.cos(pitch);
  const xExtent = (weeks / 2 + 0.38) * Math.abs(c) + 3.88 * Math.abs(s);
  const base = (weeks / 2 + 0.38) * Math.abs(s) + 3.88 * Math.abs(c);
  const bottom = -base * u;
  let roof = -bottom;
  const extra = ((Math.abs(s) + Math.abs(c)) * FOOTPRINT) / 2;
  for (const cell of cells)
    roof = Math.max(
      roof,
      v * cell.height + u * (extra - s * cell.x - c * cell.z),
    );
  const caption = Math.min(height * 0.14, width < 480 ? 17 : 23);
  const fit = Math.min(
    (width - 12) / (2 * xExtent),
    (height - caption - 12) / (roof - bottom),
  );
  const scale = fit * zoom;
  const px = width / 2 - cx * width * zoom;
  const py =
    (height - caption) / 2 + ((roof + bottom) * scale) / 2 - cy * height * zoom;
  const a = (2 * scale) / width,
    b = (2 * scale) / height;
  const matrix = new Float32Array([
    c * a,
    -s * u * b,
    (-s * v) / 64,
    0,
    0,
    v * b,
    -u / 64,
    0,
    -s * a,
    -c * u * b,
    (-c * v) / 64,
    0,
    (2 * px) / width - 1,
    1 - (2 * py) / height,
    0,
    1,
  ]);
  function screen(x: number, y: number, z: number) {
    return {
      x: px + (c * x - s * z) * scale,
      y: py + (u * (s * x + c * z) - v * y) * scale,
    };
  }
  // Shoot a parallel ray in local grid coordinates. The largest depth
  // intersection wins, even when it belongs to a day with no contributions.
  function pick(x: number, y: number, t: number) {
    const right = (x - px) / scale,
      up = (py - y) / scale;
    const origin = [right * c - up * s * u, up * v, -s * right - c * up * u];
    const axis = [s * v, u, c * v];
    let best = -1,
      front = -Infinity;
    const half = FOOTPRINT / 2;
    cells.forEach((cell, i) => {
      const lo = [cell.x - half, 0, cell.z - half];
      const hi = [cell.x + half, top(cell, t), cell.z + half];
      let near = Infinity,
        far = -Infinity;
      for (let j = 0; j < 3; j++) {
        const d = axis[j]!,
          o = origin[j]!;
        if (Math.abs(d) < 1e-8) {
          if (o < lo[j]! || o > hi[j]!) return;
          continue;
        }
        const l = (lo[j]! - o) / d,
          h = (hi[j]! - o) / d;
        near = Math.min(near, Math.max(l, h));
        far = Math.max(far, Math.min(l, h));
        if (far > near) return;
      }
      if (near > front) {
        best = i;
        front = near;
      }
    });
    return best;
  }
  return { matrix, scale, screen, pick };
}
