# The Cognitive Core

Clément Peponnet · Head of AI at Snetor · Forward Deployed Engineer

[Portfolio](https://clementpep.github.io/) · [Français](https://clementpep.github.io/fr/) · [Español](https://clementpep.github.io/es/) · [GitHub profile](https://github.com/clementpep)

[![Daily contributions in the last 365 days. Open the interactive 3D calendar.](https://raw.githubusercontent.com/clementpep/clementpep/main/assets/generated/skyline-dark.svg)](https://clementpep.github.io/#activity)

### [Open the contribution map](https://clementpep.github.io/#activity)

Each column is a day. Weeks begin on Sunday. The first view highlights the busiest day in the last 365 days. Select a year to see it from January onward, including inactive days.

| Action | Controls |
| --- | --- |
| Turn or tilt the map | Drag with a mouse or finger. With the timeline focused, hold Shift and use the arrow keys. |
| Read a day | Hover, tap or click a column. Use the timeline, its arrows, Home or End to reach days behind taller columns. |
| Look closer | Expand the chart, pinch or use Ctrl and the wheel. |
| Return | Reset the camera with the circular arrow or a double click. Escape closes the expanded view. |

This repository contains the interactive map. The [profile README](https://github.com/clementpep/clementpep) displays a nightly rendered SVG that links here. The two workflows refresh independently, so their most recent counts can differ while work is in progress.

## How it is put together

`src/data/briefs.ts` defines the illustrated selection. `scripts/prerender.mjs` imports the rendering modules
under Node's native TypeScript stripping and writes `index.html` in English, `es/index.html` in Spanish and `fr/index.html` in French. All three stay readable with scripting disabled. JavaScript drives the interactive sculpture, chapter reader and daily calendar.

Choose **View projects** for a named index, **Contact me** for the profile or
[Reading mode](https://clementpep.github.io/?view=read) for a continuous page without WebGL.
The three featured projects are [purchasing](https://clementpep.github.io/#case-procurement),
[supplier invoices](https://clementpep.github.io/#case-fde) and
[the Azure landing zone](https://clementpep.github.io/#case-landing-zone).
Each project has its own link. Switch languages to keep the project selected.
Use **Print CV** from the profile or the index to print or save a PDF.

Choose **Explore in 3D** to open the crystal. Move the pointer across the loose strands to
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

Six orbiting stones open the chapters. The centre opens the profile with three featured projects and figures from each chapter.
Switch languages with EN, ES and FR in the top right. The current view, zoom and selection survive a language change.
The expanded images also have a language switch. Each URL can be shared or printed as a three-page CV.

| Destination | Permanent fragment | Content |
| --- | --- | --- |
| Wavestone | `#track-record` | CAC 40 clients, AI Lab and five projects, starting with the purchasing workflow |
| Snetor | `#work` | Before and after, AI audit, delivery process, AI Hub, product catalogue, autonomous agents, finance, logistics and freight |
| Hackathons | `#side-projects` | Gradio award, project diagram, Microsoft × ENGIE photos and ServiceNow RAG |
| Certifications | `#certifications` | Five certifications from four issuers, including Claude Code 101 and Claude Code in Action, plus two schools |
| GitHub | `#activity` | 3D daily calendar, public repositories and badges |
| Azure | `#infra` | Azure landing zone, GitHub CI/CD, security checks, backend and frontend tests, and business applications with Claude Code |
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

### Calendar rendering

The build reads the public calendar once. The profile total, the date range buttons
and the static grid use the same snapshot. The browser only receives the start
of each period and its sequence of daily counts, together with the accessible
SVG for the rolling year. The full calendar remains available offline.

Entering the activity section loads a small WebGL2 renderer. It draws the
columns in one instanced pass, using an orthographic camera that fits the
current silhouette. Ray picking uses the heights of the last displayed frame.
The height follows the square root of the daily count relative to the maximum.
The four nonzero colours follow quartiles across active days. The text always
gives the exact count. The renderer rests between interactions after the opening wave.

With reduced motion or Pause, manual orbit and inspection remain available.
If WebGL fails, the same dates are available in a flat calendar. Without scripts,
each square has a dated title. The public repository and badge counts are maintained
in `src/sections/achievements.ts`.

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
| `src/activity/` | Lazy WebGL calendar, camera, daily controls and flat SVG. |
| `src/data/activity.ts` | Daily statistics and rolling window used by `src/sections/activity.ts`. |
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
repository links and forbidden content in the shipped HTML and JavaScript. The daily counts are validated against the public calendar. No private repository names, commit details or audit coordinates are included. Review rendered images whenever the source art changes.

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
calendar includes the day of the latest successful fetch. A missing day aborts the refresh and preserves the committed snapshot. A failing confidentiality gate blocks the deploy.

## Offline review

Build the standalone portfolio and motion viewer with the commands in the
[QA guide](scripts/qa/README.md). Open the resulting Portfolio.html locally for
the complete interactive experience.

In Diaphragme.html, select a pose and enable **Matière seule** to keep the
glass and strands moving. Drag to rotate or pinch to zoom. Pause freezes
both the choreography and the material.
