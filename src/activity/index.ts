import '../styles/activity-summary.css';
import { gridDays, type Day } from '../data/grid.ts';
import type { Lang } from '../data/briefs.ts';
import { dayCopy, renderFlatCalendar } from './calendar.ts';
import { home } from './projection.ts';
import type { MapHandle } from './map.ts';

// A language change replaces the reader, but keeps the user's place in time.
const view = home();
let lastRange = 'last',
  lastDate = '';
let unmount: (() => void) | undefined;
export function mountActivity(section: HTMLElement): void {
  unmount?.();
  const controller = new AbortController();
  const { signal } = controller;
  const lang = document.documentElement.lang as Lang;
  const x = dayCopy(lang);
  const flatHelp = {
    en: 'Choose a day using the grid or arrow keys.',
    es: 'Elige un día en el calendario o con las flechas.',
    fr: 'Choisissez un jour dans la grille ou avec les flèches.',
  }[lang];
  const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
    section.querySelector<T>(selector)!;
  const root = el('.activity');
  const dialog = el<HTMLDialogElement>('.sky-space');
  const stage = el('.activity__stage');
  const canvas = el<HTMLCanvasElement>('.activity__canvas');
  const pin = el('[data-pin]');
  const labels = el('.activity__months');
  const poster = el('.activity__poster');
  const reset = el<HTMLButtonElement>('[data-reset]');
  const expand = el<HTMLButtonElement>('[data-expand]');
  const slider = el<HTMLInputElement>('.sky-track input');
  const tipDate = el('.sky-tip span');
  const tipAmount = el('.sky-tip strong');
  const date = el('.day-reading span');
  const amount = el('.day-reading strong');
  const buttons = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-range]'),
  );
  const prev = el<HTMLButtonElement>('[data-step="-1"]');
  const next = el<HTMLButtonElement>('[data-step="1"]');
  const status = el('[role="status"]');
  let days: Day[] = [];
  let peak = 0,
    selected = 0,
    current = -1;
  let map: MapHandle | null = null;
  let near = false,
    loading = false,
    lost = false,
    started = false;
  el('#sky-help').textContent = flatHelp;
  el('.sky-tools').hidden = false;
  el('.sky-scrub').hidden = false;

  function react(index: number) {
    const day = days[index];
    section.dispatchEvent(
      new CustomEvent('portfolio:day', {
        bubbles: true,
        detail: day
          ? {
              bearing: (index + 0.5) / days.length - 0.5,
              intensity: day.count / Math.max(1, peak),
            }
          : null,
      }),
    );
  }
  function show(index: number, commit: boolean, interactive = true) {
    if (index >= 0 && commit) {
      selected = index;
      lastDate = days[index]!.date;
    }
    const i = index === -1 ? selected : index;
    if (interactive) react(index);
    if (i === current) return;
    const day = days[i]!;
    if (!map) {
      poster.querySelector('[data-point]')?.removeAttribute('data-point');
      poster.querySelectorAll('rect')[i]?.setAttribute('data-point', '');
    }
    current = i;
    slider.valueAsNumber = i;
    slider.setAttribute('aria-valuetext', x.describe(day));
    date.textContent = x.date(day);
    amount.textContent = x.amount(day.count);
    tipDate.textContent = date.textContent;
    tipAmount.textContent = amount.textContent;
    prev.setAttribute('aria-disabled', String(i === 0));
    next.setAttribute('aria-disabled', String(i === days.length - 1));
    map?.select(i);
  }

  function selectRange(button: HTMLButtonElement, restore: boolean) {
    lastRange = button.dataset.range!;
    const counts = button.dataset.counts!.split(',').map(Number);
    days = gridDays(Number(button.dataset.start), counts);
    peak = Math.max(...counts);
    const total = counts.reduce((sum, n) => sum + n, 0);
    const active = Number(button.dataset.activeDays);
    const streak = Number(button.dataset.streak);
    const one = { fr: 'jour actif', es: 'día activo', en: 'active day' }[lang];
    el('[data-stat=total]').textContent = x.number.format(total);
    el('[data-stat=unit]').textContent = x.unit(total);
    el('[data-stat=stats]').textContent =
      active +
      ' ' +
      (active === 1 ? one : x.active) +
      (streak > 1 ? ' · ' + streak + ' ' + x.streak : '');
    for (const option of buttons)
      option.setAttribute('aria-pressed', String(option === button));
    slider.max = String(days.length - 1);
    el('.sky-bounds span').textContent = x.date(days[0]!);
    el('.sky-bounds span:last-child').textContent = x.date(days.at(-1)!);
    const saved = restore ? days.findIndex((d) => d.date === lastDate) : -1;
    selected = saved >= 0 ? saved : counts.indexOf(peak);
    current = -1;
    if (!restore || lastRange !== 'last')
      poster.innerHTML = renderFlatCalendar(days, x);
    if (!restore) {
      view.cx = view.cy = 0;
      view.zoom = 1;
      react(-1);
    }
    map?.show(days, selected, !restore);
    show(selected, true, false);
  }

  selectRange(
    buttons.find((b) => b.dataset.range === lastRange) ?? buttons[0]!,
    true,
  );
  buttons.forEach((b) =>
    b.addEventListener(
      'click',
      () => {
        if (b.dataset.range !== lastRange) selectRange(b, false);
      },
      { signal },
    ),
  );
  for (const arrow of [prev, next]) {
    arrow.addEventListener(
      'click',
      () => {
        const i = selected + Number(arrow.dataset.step);
        if (!days[i]) return;
        show(i, true);
        status.textContent = x.describe(days[i]!);
      },
      { signal },
    );
  }
  slider.addEventListener('input', () => show(slider.valueAsNumber, true), {
    signal,
  });
  slider.addEventListener(
    'keydown',
    (e) => {
      if (!map || !e.shiftKey || !e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const x = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
      const y = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
      map.orbit((-x * Math.PI) / 12, (y * Math.PI) / 18);
    },
    { signal },
  );
  slider.addEventListener('blur', () => react(-1), { signal });
  poster.addEventListener(
    'click',
    (e) => {
      if (!(e.target instanceof SVGRectElement)) return;
      const i = Array.from(poster.querySelectorAll('rect')).indexOf(e.target);
      show(i, true);
    },
    { signal },
  );
  reset.addEventListener('click', () => map?.resetView(), { signal });

  let scroll = 0;
  function sizeButton(open: boolean) {
    expand.title = open ? x.close : x.expand;
    expand.setAttribute('aria-label', expand.title);
  }
  expand.addEventListener(
    'click',
    () => {
      if (dialog.open) {
        dialog.close();
        return;
      }
      scroll = document.getElementById('main')!.scrollTop;
      // Keep the inline space reserved, so neither the badges nor the scroll
      // position move while the same WebGL canvas is in the top layer.
      const host = root.parentElement!;
      host.style.minHeight = host.offsetHeight + 'px';
      dialog.append(root);
      sizeButton(true);
      dialog.showModal();
      map?.resize();
      expand.focus({ preventScroll: true });
    },
    { signal },
  );
  dialog.addEventListener(
    'close',
    () => {
      dialog.before(root);
      root.parentElement!.style.minHeight = '';
      sizeButton(false);
      document.getElementById('main')!.scrollTop = scroll;
      map?.resize();
      expand.focus({ preventScroll: true });
    },
    { signal },
  );
  dialog.addEventListener(
    'click',
    (e) => {
      if (e.target === dialog) dialog.close();
    },
    { signal },
  );
  const exit = () => {
    if (
      dialog.open &&
      location.hash !== '#activity' &&
      location.hash !== '#github'
    )
      dialog.close();
  };
  window.addEventListener('hashchange', exit, { signal });
  document.addEventListener('portfolio:route', exit, { signal });

  function updateActive() {
    map?.setActive(near && !document.hidden);
  }
  function fallback() {
    map?.dispose();
    map = null;
    el('#sky-help').textContent = flatHelp;
    stage.removeAttribute('data-live');
    labels.replaceChildren();
    pin.hidden = true;
    current = -1;
    show(selected, true, false);
  }
  async function load() {
    if (!near || map || loading || lost || signal.aborted || document.documentElement.classList.contains('no-core')) return;
    loading = true;
    try {
      const { createMap } = await import('./map.ts');
      if (!near || lost || signal.aborted) return;
      map = createMap(canvas, { pin, labels, month: x.month }, view, show);
      if (!map) return;
      map.show(days, selected, !started);
      started = true;
      el('#sky-help').textContent = x.use;
      stage.setAttribute('data-live', '');
      updateActive();
    } catch {
      fallback();
    } finally {
      loading = false;
    }
  }
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      lost = true;
      fallback();
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      lost = false;
      void load();
    },
    { signal },
  );
  document.addEventListener('visibilitychange', updateActive, { signal });
  const visibility = new IntersectionObserver((entries) => {
    near = entries.at(-1)!.isIntersecting;
    updateActive();
    if (near) void load();
    else react(-1);
  });
  visibility.observe(stage);
  unmount = () => {
    controller.abort();
    visibility.disconnect();
    map?.dispose();
    if (map)
      canvas
        .getContext('webgl2')
        ?.getExtension('WEBGL_lose_context')
        ?.loseContext();
  };
}
