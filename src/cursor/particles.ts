/**
 * A field of fine dots behind the page. The pointer pushes nearby dots away;
 * they spring back to their place and tint Snetor green while they are
 * displaced. Quiet at rest (dim dots on a regular grid), alive under the mouse.
 *
 * Only on a fine pointer (no touch) and without reduced motion. The loop runs
 * while a dot is moving and stops once the field has settled.
 */

const GAP = 22;
const RADIUS = 90;
const PUSH = 2.4;
const SPRING = 0.06;
const DAMPING = 0.82;
const DOT = 2;
const REST = 'rgba(21, 43, 71, 0.13)';
/* Snetor pastel, emerald and green as a dot is pushed further. */
const GREENS = ['#8ccaae', '#168c74', '#007d36'] as const;

interface Dot {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function mountCursorParticles(): void {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || reduced.matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-field';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let dots: Dot[] = [];
  let px = -1e4;
  let py = -1e4;
  let running = false;

  const draw = (): boolean => {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    let moving = false;
    const r2 = RADIUS * RADIUS;
    for (const d of dots) {
      const dx = d.x - px;
      const dy = d.y - py;
      const dist2 = dx * dx + dy * dy;
      if (dist2 < r2) {
        const f = ((r2 - dist2) / r2) * (PUSH / Math.sqrt(dist2 + 1));
        d.vx += dx * f;
        d.vy += dy * f;
      }
      d.vx = (d.vx + (d.ox - d.x) * SPRING) * DAMPING;
      d.vy = (d.vy + (d.oy - d.y) * SPRING) * DAMPING;
      d.x += d.vx;
      d.y += d.vy;

      const off = Math.hypot(d.x - d.ox, d.y - d.oy);
      if (off > 0.15 || Math.abs(d.vx) + Math.abs(d.vy) > 0.05) moving = true;
      else {
        d.x = d.ox;
        d.y = d.oy;
      }
      const t = Math.min(1, off / 14);
      if (t > 0.08) {
        ctx.globalAlpha = 0.35 + 0.5 * t;
        ctx.fillStyle = GREENS[Math.min(GREENS.length - 1, Math.floor(t * GREENS.length))] ?? GREENS[0];
      } else {
        ctx.globalAlpha = 1;
        ctx.fillStyle = REST;
      }
      ctx.fillRect(d.x - DOT / 2, d.y - DOT / 2, DOT, DOT);
    }
    ctx.globalAlpha = 1;
    return moving;
  };

  const frame = () => {
    if (draw()) requestAnimationFrame(frame);
    else running = false;
  };

  const wake = () => {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots = [];
    for (let y = GAP / 2; y < h; y += GAP) {
      for (let x = GAP / 2; x < w; x += GAP) dots.push({ ox: x, oy: y, x, y, vx: 0, vy: 0 });
    }
    draw();
  };

  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      px = event.clientX;
      py = event.clientY;
      wake();
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    px = py = -1e4;
    wake();
  });
  window.addEventListener('resize', resize, { passive: true });
  resize();
}
