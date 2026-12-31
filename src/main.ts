import '@fontsource-variable/raleway';

import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import './styles/print.css';

import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import './styles/core.css';
import './styles/edition.css';
import './styles/explore.css';
import './styles/briefs.css';
import './styles/curves.css';
import './styles/achievements.css';
import './styles/edition-x.css';
import './styles/sound.css';
import './styles/field.css';
import './styles/azure-plan.css';
import './styles/snetor.css';
import './styles/priority-map.css';
import './styles/wavestone.css';
import './styles/paths.css';
import { installPaths } from './paths.ts';
import { installAzurePlan } from './sections/azure-plan.ts';
import { installLanguages } from './language.ts';
import { mountActivity } from './activity/index.ts';
import { start } from './core/story';
import { installGallery } from './sections/gallery';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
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

  if (
    reducedMotion.matches ||
    document.documentElement.hasAttribute('data-paused')
  ) {
    nodes.forEach((el) => el.setAttribute('data-reveal', 'in'));
    return;
  }

  observeOnce(nodes, (el) => el.setAttribute('data-reveal', 'in'));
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
    topbar.dataset['visible'] = String(
      window.scrollY > hero.offsetHeight * 0.7,
    );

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

// Expand native disclosures only for the lifetime of the print job.
const printDetails = new Set<HTMLDetailsElement>();
window.addEventListener('beforeprint', () => {
  document
    .querySelectorAll<HTMLDetailsElement>('details:not([open])')
    .forEach((el) => {
      printDetails.add(el);
      el.open = true;
    });
});
window.addEventListener('afterprint', () => {
  printDetails.forEach((el) => {
    el.open = false;
  });
  printDetails.clear();
});

installLanguages();
installPaths();
installAzurePlan();
start();
installGallery();
initReveals();
initChrome();

const activity = document.querySelector<HTMLElement>('#activity');
if (activity) mountActivity(activity);
