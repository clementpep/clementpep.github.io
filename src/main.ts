import '@fontsource-variable/raleway';

import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import './styles/print.css';

import Lenis from 'lenis';

import { mountActivity } from './activity/index.ts';
import { mountCursorParticles } from './cursor/particles.ts';

/**
 * Page behaviour. Deliberately dependency-light: the reveals, the hero entry
 * and the counters are an IntersectionObserver and one rAF tween, which is a
 * fair trade against 44 kB gzip of animation library on the critical path.
 * Lenis stays — inertial scrolling is the one thing that would be genuinely
 * worse hand-rolled, and it costs a few kilobytes.
 */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ------------------------------------------------------- smooth scrolling -- */

function initScroll(): void {
  if (reducedMotion.matches) return;

  const lenis = new Lenis({ duration: 1.05, smoothWheel: true });

  const raf = (time: number) => {
    lenis.raf(time);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);

  // Anchor links have to go through Lenis or they fight it.
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector<HTMLElement>(id);
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, { offset: -24 });
    });
  });
}

/* -------------------------------------------------------------- spotlight -- */

/** Cards follow the pointer with a soft light: two custom properties, no layout. */
function initSpotlight(): void {
  if (!window.matchMedia('(hover: hover)').matches) return;
  document.querySelectorAll<HTMLElement>('[data-spotlight]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - box.left}px`);
      card.style.setProperty('--my', `${event.clientY - box.top}px`);
    });
  });
}

/* ---------------------------------------------------------------- levers -- */

/** A lever card under the pointer or focus lights its own bubbles on the map. */
function initLevers(): void {
  const map = document.querySelector<HTMLElement>('.map');
  if (!map) return;
  document.querySelectorAll<HTMLElement>('[data-lever]').forEach((card) => {
    const on = () => (map.dataset['focus'] = card.dataset['lever'] ?? '');
    const off = () => delete map.dataset['focus'];
    card.addEventListener('pointerenter', on);
    card.addEventListener('pointerleave', off);
    card.addEventListener('focus', on);
    card.addEventListener('blur', off);
  });
}

/* ---------------------------------------------------------- scroll reveals */

function observeOnce(
  elements: Iterable<HTMLElement>,
  onEnter: (el: HTMLElement) => void,
  rootMargin = '0px 0px -12% 0px',
): void {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        onEnter(entry.target as HTMLElement);
        observer.unobserve(entry.target);
      }
    },
    { rootMargin },
  );

  for (const el of elements) observer.observe(el);
}

function initReveals(): void {
  const nodes = document.querySelectorAll<HTMLElement>('[data-reveal]');

  if (reducedMotion.matches) {
    nodes.forEach((el) => el.setAttribute('data-reveal', 'in'));
    return;
  }

  observeOnce(nodes, (el) => el.setAttribute('data-reveal', 'in'));
}

/* ------------------------------------------------------------- counters -- */

const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;

function initCounters(): void {
  const nodes = document.querySelectorAll<HTMLElement>('[data-count]');

  const format = (value: number, decimals: number): string =>
    value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const settle = (node: HTMLElement, target: number, decimals: number, suffix: string) => {
    node.textContent = `${format(target, decimals)}${suffix}`;
  };

  nodes.forEach((node) => {
    const target = Number(node.dataset['count'] ?? 0);
    const suffix = node.dataset['suffix'] ?? '';
    const decimals = Number.isInteger(target) ? 0 : 2;

    if (reducedMotion.matches) {
      settle(node, target, decimals, suffix);
      return;
    }

    node.textContent = `${format(0, decimals)}${suffix}`;

    observeOnce([node], () => {
      const duration = 1300;
      const start = performance.now();

      const step = (now: number) => {
        const t = Math.min((now - start) / duration, 1);
        node.textContent = `${format(target * easeOutCubic(t), decimals)}${suffix}`;
        if (t < 1) requestAnimationFrame(step);
        else settle(node, target, decimals, suffix);
      };

      requestAnimationFrame(step);
    });
  });
}

/* --------------------------------------------------------- topbar/progress */

function initChrome(): void {
  const topbar = document.querySelector<HTMLElement>('.topbar');
  const progress = document.querySelector<HTMLElement>('.progress');
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!topbar || !progress || !hero) return;

  let ticking = false;

  const paint = () => {
    ticking = false;
    topbar.dataset['visible'] = String(window.scrollY > hero.offsetHeight * 0.7);

    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(paint);
  };

  paint();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  // Mark the section currently occupying the upper half of the viewport.
  const links = new Map<string, HTMLAnchorElement>();
  topbar.querySelectorAll<HTMLAnchorElement>('.topbar__nav a').forEach((a) => {
    const id = a.getAttribute('href')?.slice(1);
    if (id) links.set(id, a);
  });

  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const link = links.get(entry.target.id);
        if (!link || !entry.isIntersecting) continue;
        links.forEach((other) => other.removeAttribute('aria-current'));
        link.setAttribute('aria-current', 'true');
      }
    },
    { rootMargin: '-20% 0px -70% 0px' },
  );

  links.forEach((_, id) => {
    const target = document.getElementById(id);
    if (target) spy.observe(target);
  });
}

/* ------------------------------------------------------------------ boot -- */

document.documentElement.dataset['booted'] = 'true';

initScroll();
initSpotlight();
initLevers();
initReveals();
initCounters();
initChrome();
mountCursorParticles();

const activity = document.querySelector<HTMLElement>('#activity');
if (activity) mountActivity(activity);
