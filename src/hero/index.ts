import type { FieldHandle } from './field.ts';

/**
 * The guards that decide whether the field runs at all.
 *
 * The hero renders as a static poster gradient until three conditions hold: the
 * visitor has not asked for reduced motion, the device advertises WebGL2, and
 * the browser has gone idle. If any fails, the poster is the final state and the
 * field chunk is never fetched.
 */

function supportsWebGL2(): boolean {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2'));
  } catch {
    return false;
  }
}

/**
 * Runs after the load event, then at the browser's convenience.
 *
 * The field is ambient decoration; it has no business competing with the page
 * for main-thread time while anything else is still arriving. Generating the
 * buffers and uploading them is a few tens of milliseconds, and that is a few
 * tens of milliseconds the visitor should never be able to feel.
 */
function whenSettled(run: () => void): void {
  const schedule = () => {
    // Safari only shipped requestIdleCallback recently; the timeout is the floor.
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 4000 });
    } else {
      window.setTimeout(run, 600);
    }
  };

  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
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
    whenSettled(() => {
      void import('./field.ts')
        .then(({ createField }) => {
          field = createField(canvas);
          if (!field) return;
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
