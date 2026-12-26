# clementpep.github.io

Personal site — [clementpep.github.io](https://clementpep.github.io).

## How it is put together

`src/data/briefs.ts` defines the illustrated selection. `scripts/prerender.mjs` imports the rendering modules
under Node's native TypeScript stripping and writes a complete `index.html`, so the
shipped page stays readable with scripting disabled. JavaScript drives the interactive sculpture, chapter reader and monthly charts.

The crystal is the entry point. Drag to turn it, use the wheel or pinch to zoom,
then click or tap to unfold it. Hold and lift for direct control of the opening.
Choose a stone to read a chapter, or choose the centre for the profile. Escape
returns to the previous level. Use Tab and Enter to explore without dragging.
The browser history and existing fragment URLs work across chapters.

The reader scrolls within a chapter. Each numbered piece selects one of its entries.
Work and Timeline contain the employer projects. The old `#side-projects` link
now opens a single hackathon project with three views. Select an image to enlarge it.
Use the arrows for the demo, and Escape to return. The HTML fallback uses the same
selection and the print stylesheet groups the hackathon into one CV entry.
See the [QA guide](scripts/qa/README.md) to reproduce the interaction and performance checks.

| Path | What it holds |
| --- | --- |
| `src/data/content.ts` | Underlying records. Only the approved selection goes into the page. |
| `src/data/briefs.ts` | Short outcomes, details and the hackathon story. |
| `scripts/illustrations/` | Self-contained drawings, logo credits and screenshot provenance. |
| `src/sections/render.ts` | Markup, assembled at build time. |
| `src/core/` | Three.js geometry, shaders, deterministic poses, navigation and quality. |
| `scripts/blender/` | Blender motion layout and track exporter. See its README. |
| `scripts/qa/` | Browser regression checks, capture and profiling. |
| `src/activity/` | Period controls. Earlier daily views remain outside the bundle. |
| `src/data/activity.ts` | Build-time input for the monthly aggregates in `src/sections/aggregate.ts`. |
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

`scripts/check-selection.mjs` checks the final case order, media inventory, diagram labels,
repository links and forbidden content in the shipped HTML and JavaScript. No daily
contributions or raw audit coordinates are sent to the browser. Review the rendered
images separately whenever the source art changes.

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
activity section reflects completed months. The committed snapshot is used if the fetch fails. A failing confidentiality gate blocks the deploy.

## Offline review

Build the standalone portfolio and motion viewer with the commands in the
[QA guide](scripts/qa/README.md). Open the resulting Portfolio.html locally for
the complete interactive experience.

In Diaphragme.html, select a pose and enable **Matière seule** to keep the
glass and strands moving. Drag to rotate or pinch to zoom. Pause freezes
both the choreography and the material.
