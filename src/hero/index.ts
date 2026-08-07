import type { FieldHandle } from './field';

/**
 * Everything that could keep three.js off the critical path lives here.
 *
 * The hero renders as a static poster gradient until all three conditions hold:
 * the visitor has not asked for reduced motion, the device advertises WebGL2,
 * and the browser is idle enough to fetch a second chunk. If any fails, the
 * poster is the final state and nothing is downloaded.
 */

function supportsWebGL2(): boolean {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2'));
  } catch {
    return false;
  }
}

function whenIdle(run: () => void): void {
  // Safari only shipped requestIdleCallback recently; the timeout is the floor.
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 2500 });
  } else {
    window.setTimeout(run, 400);
  }
}

export interface HeroHandle {
  /** 0 while the hero fills the viewport, 1 once it has fully scrolled away. */
  setProgress(value: number): void;
}

export function mountHero(canvas: HTMLCanvasElement, hero: HTMLElement): HeroHandle {
  let field: FieldHandle | null = null;
  let pending = 0;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (!reducedMotion.matches && supportsWebGL2()) {
    whenIdle(() => {
      void import('./field')
        .then(({ createField }) => {
          field = createField(canvas);
          field.setProgress(pending);
          canvas.dataset['live'] = 'true';

          // Stop rendering entirely once the hero has left the viewport.
          const observer = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (entry) field?.setActive(entry.isIntersecting);
            },
            { threshold: 0 },
          );
          observer.observe(hero);

          // Someone can turn reduced motion on mid-session.
          reducedMotion.addEventListener('change', (event) => {
            if (event.matches) {
              field?.dispose();
              field = null;
              delete canvas.dataset['live'];
              observer.disconnect();
            }
          });
        })
        .catch(() => {
          /* Poster gradient stands in. Nothing to report to the visitor. */
        });
    });
  }

  return {
    setProgress(value) {
      pending = value;
      field?.setProgress(value);
    },
  };
}
