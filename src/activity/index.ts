import { buildRange, formatDate, formatNumber, today, type RangeStats } from '../data/activity.ts';
import type { MapHandle } from './map.ts';

/**
 * Wires the activity section. The range buttons and the figures beside the map
 * work with or without WebGL; the 3D map itself is a separate chunk fetched
 * only when the section comes near the viewport, on a device with WebGL2.
 * Without it, the prerendered flat calendar stays as the final state.
 */

function supportsWebGL2(): boolean {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

function fill(root: HTMLElement, range: RangeStats): void {
  const set = (key: string, value: string) => {
    const el = root.querySelector<HTMLElement>(`[data-stat="${key}"]`);
    if (el) el.textContent = value;
  };
  set('total', formatNumber(range.total));
  set('active', `${range.active} / ${range.span}`);
  set('best', formatNumber(range.best.count));
  set('best-date', formatDate(range.best.date));
  set('longest', `${range.longest.length} days`);
  set('longest-dates', range.longest.start && range.longest.end ? `${formatDate(range.longest.start)} → ${formatDate(range.longest.end)}` : '—');
  set('label', range.label);
}

export function mountActivity(section: HTMLElement): void {
  const stage = section.querySelector<HTMLElement>('.activity__stage');
  const canvas = section.querySelector<HTMLCanvasElement>('.activity__canvas');
  const tooltip = section.querySelector<HTMLElement>('.activity__tooltip');
  const labels = section.querySelector<HTMLElement>('.activity__months');
  const panel = section.querySelector<HTMLElement>('.activity__figures');
  const buttons = [...section.querySelectorAll<HTMLButtonElement>('[data-range]')];
  const reset = section.querySelector<HTMLButtonElement>('[data-reset]');
  if (!stage || !canvas || !tooltip || !labels || !panel) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cache = new Map<string, RangeStats>();
  const range = (id: string): RangeStats => {
    let r = cache.get(id);
    if (!r) {
      r = buildRange(id);
      cache.set(id, r);
    }
    return r;
  };

  let map: MapHandle | null = null;
  let current = 'last';

  const select = (id: string) => {
    current = id;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset['range'] === id)));
    fill(panel, range(id));
    map?.show(range(id));
  };

  buttons.forEach((b) => b.addEventListener('click', () => select(b.dataset['range'] ?? 'last')));
  reset?.addEventListener('click', () => map?.resetView());

  if (!supportsWebGL2()) return;

  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      void import('./map.ts')
        .then(({ createMap }) => {
          map = createMap(canvas, { tooltip, labels }, { reducedMotion, today });
          if (!map) return;
          stage.dataset['live'] = 'true';

          // Start the wave only when the visitor can actually see it.
          let started = false;
          const visible = new IntersectionObserver(
            (items) => {
              const entry = items[0];
              if (!entry) return;
              if (entry.isIntersecting && !started) {
                started = true;
                map?.show(range(current));
              }
              map?.setActive(entry.isIntersecting);
            },
            { threshold: 0.25 },
          );
          visible.observe(stage);
        })
        .catch(() => {
          /* The flat calendar stands in. */
        });
    },
    { rootMargin: '600px 0px' },
  );
  near.observe(stage);
}
