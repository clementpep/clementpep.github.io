# clementpep.github.io

Personal site — [clementpep.github.io](https://clementpep.github.io).

## How it is put together

`src/data/briefs.ts` defines the illustrated selection. `scripts/prerender.mjs` imports the rendering modules
under Node's native TypeScript stripping and writes `index.html` in English, `es/index.html` in Spanish and `fr/index.html` in French. All three stay readable with scripting disabled. JavaScript drives the interactive sculpture, chapter reader and monthly charts.

The crystal is the entry point. Move the pointer across the loose strands to
bend them and tilt the nearby stones. Reduced motion and Pause disable that response.
Drag to turn the crystal, use the wheel or pinch to zoom,
then click or tap to unfold it. Hold and lift for direct control of the opening.
Choose a stone to read a chapter, or choose the centre for the profile. Escape
returns to the previous level. Use Tab and Enter to explore without dragging.
The gesture hints fade after use. The help dialog keeps the full instructions.
The browser history and existing fragment URLs work across chapters.

The first interaction with the sculpture starts a quiet piano piece. The music
rests for 12, 24, 16 and 32 seconds between successive plays. Each outer
stone has a short strike, while the central gem rings longer. Brush across
the strands for a stereo string sound. These sounds remain playable during
the rests. The waveform button in the header
mutes both music and effects, including before the first gesture. The browser
remembers the choice when local storage is available. The score continues
through language changes, softens during reading and pauses in hidden tabs.

Six orbiting stones open the chapters. The centre opens a profile with one figure from each chapter.
Switch languages with EN, ES and FR in the top right. A single WebGL scene keeps the current view, zoom and selection.
The expanded images also have a language switch. Each URL can be shared or printed as a three-page CV.

| Destination | Permanent fragment | Content |
| --- | --- | --- |
| Wavestone | `#track-record` | CAC 40 clients, AI Lab and five projects, starting with the purchasing workflow |
| Snetor | `#work` | Before and after, AI audit, delivery process, AI Hub, product catalogue, autonomous agents, finance, logistics and freight |
| Hackathons | `#side-projects` | Gradio award, project diagram, Microsoft × ENGIE photos and ServiceNow RAG |
| Certifications | `#certifications` | Five certifications from four issuers, including Claude Code 101 and Claude Code in Action, plus two schools |
| GitHub | `#activity` | Monthly contributions, public repositories and badges |
| Azure | `#infra` | Infrastructure, deployment and model access |
| Profile | `#profile` | Portrait, AI leadership, Forward Deployed Engineer work, contact and combined figures |

Scroll inside a chapter or select a numbered control. Enlarge an image to inspect its details.
Use the gallery arrows to move between hackathon entries. Press Escape to return.
The seven Snetor controls start with a comparison, a priority matrix and the
four delivery stages. Select a region in the matrix to see how business value
and complexity determine who handles a request. The regions describe the
method and contain no individual audit records. The central profile shows the
current licence count, while the Snetor chapter shows the change over time.

The two catalogue examples use fictional data. Open the diagrams below them
to inspect the architecture. On the Azure plans, select a component or use
the arrow keys to see its role. This works even with scripting disabled.

Explore the GitHub chart by mouse, touch or arrow keys. The month turns
the sculpture and the contribution count controls the light relative to
the busiest month in the selected period. Pause and reduced motion keep
the chart usable with the sculpture at rest. Activity totals are computed
at build time. The public repository and badge counts are a snapshot, maintained in
`src/sections/achievements.ts`.

See the [QA guide](scripts/qa/README.md) to reproduce the interaction and performance checks.

| Path | What it holds |
| --- | --- |
| `src/data/content.ts` | Underlying records. Only the approved selection goes into the page. |
| `src/data/briefs.ts` | Trilingual outcomes, technical details and hackathons. |
| `scripts/illustrations/` | Self-contained drawings, logo credits and screenshot provenance. |
| `src/sections/render.ts` | Markup, assembled at build time. |
| `src/core/` | Three.js geometry, shaders, deterministic poses, navigation, sound and quality. |
| `public/audio/` | Original piano loop and one indexed file of stone and wire sounds. |
| `scripts/blender/` | Blender motion layout and track exporter. See its README. |
| `scripts/qa/` | Browser regression checks, capture and profiling. |
| `src/activity/` | Period controls. Earlier daily views remain outside the bundle. |
| `src/data/activity.ts` | Build-time input for the monthly aggregates in `src/sections/aggregate.ts`. |
| `src/data/contributions.ts` | Generated snapshot of the public contribution calendar. |
| `src/styles/` | Tokens, base, sections, print. |
| `scripts/prerender.mjs` | Writes all three static pages. |
| `scripts/fetch-contributions.mjs` | Refreshes the contribution snapshot (`npm run fetch:contributions`). |
| `scripts/check-confidential.mjs` | Publication gate — see below. |

All three HTML pages and the diagrams are generated and git-ignored. Edit the sources above.

## Publication gate

The source material behind this site is an internal knowledge base that also holds
tenant identifiers, resource names, vendor quotes under NDA, colleague names and open
security findings. `npm run build` fails if any of those patterns reach `dist/`.

`scripts/check-selection.mjs` checks the final case order, media inventory, diagram labels,
repository links and forbidden content in the shipped HTML and JavaScript. No daily
contributions or raw audit coordinates are sent to the browser. Review the rendered
images separately whenever the source art changes.

The four [Wavestone client marks](scripts/illustrations/wavestone.md) appear together
in the consulting header. The individual projects stay anonymous. The publishing
check allows the exact Alstom logo element only in this header on the three localized
pages. The purchasing comparison uses time per request and a pre-deployment
staffing baseline. It provides no estimate of staffing changes or annual savings.

Adding a rule to `scripts/check-confidential.mjs` is cheap. Removing one needs a reason.

## Commands

```bash
npm ci           # Node 24
npm test         # rendering, motion and content checks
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
