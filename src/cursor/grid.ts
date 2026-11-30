/**
 * A faint pixel wake behind the page: the viewport is an invisible grid of
 * cells, and a few of them light up in contribution green under the pointer,
 * then fade. Kept deliberately quiet — low alpha, small radius, sparse cells —
 * so it reads as texture, never as a feature.
 *
 * Only on a fine pointer (no touch) and without reduced motion. The loop runs
 * while cells are lit and stops when the last one fades out.
 */

const CELL = 12;
const RADIUS = 34;
const SPAWN = 0.12;
const DECAY = 0.93;
const MAX_ALPHA = 0.22;
const GREENS = ['#0e4429', '#006d32', '#26a641'] as const;

export function mountCursorGrid(): void {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || reduced.matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-grid';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let cols = 0;
  let rows = 0;
  let cells = new Float32Array(0);
  const lit = new Set<number>();
  let x = -1;
  let y = -1;
  let running = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(window.innerWidth / CELL);
    rows = Math.ceil(window.innerHeight / CELL);
    cells = new Float32Array(cols * rows);
    lit.clear();
  };

  const seed = () => {
    if (x < 0) return;
    const c0 = Math.max(0, Math.floor((x - RADIUS) / CELL));
    const c1 = Math.min(cols - 1, Math.floor((x + RADIUS) / CELL));
    const r0 = Math.max(0, Math.floor((y - RADIUS) / CELL));
    const r1 = Math.min(rows - 1, Math.floor((y + RADIUS) / CELL));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const d = Math.hypot(c * CELL + CELL / 2 - x, r * CELL + CELL / 2 - y);
        if (d >= RADIUS || Math.random() > SPAWN) continue;
        const i = r * cols + c;
        const v = 1 - d / RADIUS;
        if (v > (cells[i] ?? 0)) {
          cells[i] = v;
          lit.add(i);
        }
      }
    }
  };

  const frame = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const i of lit) {
      const v = (cells[i] ?? 0) * DECAY;
      if (v < 0.02) {
        cells[i] = 0;
        lit.delete(i);
        continue;
      }
      cells[i] = v;
      ctx.globalAlpha = v * MAX_ALPHA;
      ctx.fillStyle = GREENS[Math.min(GREENS.length - 1, Math.floor(v * GREENS.length))] ?? GREENS[0];
      ctx.fillRect((i % cols) * CELL + 2, Math.floor(i / cols) * CELL + 2, CELL - 4, CELL - 4);
    }
    ctx.globalAlpha = 1;
    if (lit.size) requestAnimationFrame(frame);
    else running = false;
  };

  const wake = () => {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  };

  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      x = event.clientX;
      y = event.clientY;
      seed();
      wake();
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    x = -1;
  });
  window.addEventListener('resize', resize, { passive: true });
  resize();
}
