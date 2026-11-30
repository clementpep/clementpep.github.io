# clementpep.github.io

Personal site — [clementpep.github.io](https://clementpep.github.io).

## How it is put together

All copy lives in `src/data/content.ts`. `scripts/prerender.mjs` imports that module
under Node's native TypeScript stripping and writes a complete `index.html`, so the
shipped page is readable with scripting disabled — the JavaScript only adds motion.

The hero is a WebGL particle field that resolves from a disordered cloud into a
node-and-edge lattice as you scroll. `three.js` is loaded through a dynamic import
during browser idle time and never blocks first paint. It is skipped entirely when
the visitor prefers reduced motion or the device has no WebGL2, in which case the
poster gradient underneath is the final state.

| Path | What it holds |
| --- | --- |
| `src/data/content.ts` | Every string on the site. Edit here, nowhere else. |
| `src/sections/render.ts` | Markup, assembled at build time. |
| `src/sections/charts.ts` | The three figures, hand-built as inline SVG. |
| `src/hero/` | Particle field, shaders, and the guards that decide whether to load it. |
| `src/activity/` | The 3D contribution map (raw WebGL2, instanced boxes, CPU picking) and its controls. |
| `src/data/activity.ts` | Ranges, levels and streaks, computed from the calendar snapshot. |
| `src/data/contributions.ts` | Generated snapshot of the public contribution calendar. |
| `src/styles/` | Tokens, base, sections, print. |
| `scripts/prerender.mjs` | Writes `index.html`. |
| `scripts/fetch-contributions.mjs` | Refreshes the contribution snapshot (`npm run fetch:contributions`). |
| `scripts/check-confidential.mjs` | Publication gate — see below. |

`index.html` is generated and git-ignored. Never edit it by hand.

## Publication gate

The source material behind this site is an internal knowledge base that also holds
tenant identifiers, resource names, vendor quotes under NDA, colleague names and open
security findings. `npm run build` fails if any of those patterns reach `dist/`.

Adding a rule to `scripts/check-confidential.mjs` is cheap. Removing one needs a reason.

## Commands

```bash
npm run dev      # prerender + vite dev server
npm run build    # prerender + typecheck + bundle + confidentiality gate
npm run preview  # serve the built site
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds and publishes to
GitHub Pages. It also runs nightly, refreshing the contribution snapshot first so the
activity section follows the calendar; if that fetch fails, the committed snapshot is used. A failing confidentiality gate blocks the deploy.
