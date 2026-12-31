# The Cognitive Core · browser and motion checks

The suite runs in fresh headless Chromium profiles. The production bundle contains no QA sampler. The runner accepts local HTTP origins and writes evidence to a **new directory**. Each test records errors in `report.json`. A failure sets the final exit code to 1 after the other groups finish.

## Prepare a local review

Use Node 24, Python 3.11 or later and Chromium. Install FFmpeg with libx264 and ffprobe for movies and temporal analysis.

```sh
npm ci
npm test
npm run build
python3 -m venv /tmp/core-qa-venv
. /tmp/core-qa-venv/bin/activate
python -m pip install -r scripts/qa/requirements.txt
python -m playwright install chromium
```

Serve the production build and the development site in two separate terminals. The production preview handles interaction and performance. Development exposes deterministic WebGL snapshots.

```sh
npm run preview -- --strictPort
```

```sh
npm run dev -- --strictPort --port 5173
```

Run the checks from the repository root in the activated Python environment. Avoid modifying files during capture since Vite can reload the page. Stop other CPU-intensive tasks before profiling.

```sh
python scripts/qa/run.py --dev http://localhost:5173 --preview http://localhost:4173 \
  --out /tmp/core-review-01 --only capture ux timeline --film
python scripts/qa/hold.py --preview http://localhost:4173 --out /tmp/core-lift
python scripts/qa/run.py --preview http://localhost:4173 \
  --out /tmp/core-profile --only performance --seconds 10
```

The runner uses system Chromium when available, otherwise Playwright's installed browser. Supply a path with `--chromium`. On a trusted local site, `--swiftshader` enables software WebGL. Check the renderer in the performance report.

`run.py` runs all four groups by default. Supply `--preview` explicitly to exercise a production build. Without it, `run.py` uses the development origin. The shorter entry point `explore.py` runs the same capture, UX and performance checks, defaults to port 3000 and needs no development server.

## Direct access and reading mode

Run `python scripts/qa/paths.py --preview http://localhost:4173/` on the production build.
It checks the contact and print buttons, project links, clipboard, language changes,
the reading mode and the late arrival of the 3D module.

## GitHub calendar

Run `python -B scripts/qa/skyline.py --preview http://localhost:4173 --out /tmp/skyline-review`.
The test uses Chromium with software WebGL. It compares pixels before and after
a manual orbit, checks daily picking on mouse and touch, and exercises the slider,
language changes, leap days, the expanded view and WebGL loss and restoration.
It also runs in a time zone west of UTC so an accidental local midnight changes the expected day.

## Sound and gesture checks

Run `python -B scripts/qa/audio.py --preview http://localhost:4173` against the
local production build. Chromium verifies on-demand loading, decoding, the
seven stone offsets, a first touch sweep, quiet margins, the language switch,
a visibility change, and persistence of mute across a reload. Listen with
headphones through the first rest. The piano should decay after 56 seconds
and return around 68.36 seconds. Brush a wire during the silence and check
that the sound follows your position. Audio tests only instrument the browser under test.

The two local MP3 files were generated for this portfolio with Sound and
edited and mixed for Web Audio. `ambre.mp3` carries the stereo piano.
In `matter.mp3`, stone strikes start at seconds 0 through 5, the heart at 6,
and four brushed wires at 10, 11.8, 13.6 and 15.4. Keep those offsets in sync
with `src/core/audio.ts` when re-encoding. When editing strand motion, compare
`thread-hit.ts` with the corresponding shader paths in `fibres.ts`.

## Pointer response

With the development server running on port 5173, run
`python -B scripts/qa/proximity.py --swiftshader --out /tmp/nearby`.
The development-only combination `?q=high&seed=63&time=2&sense` holds the material
clock at two seconds and keeps pointer input live. The comparison hides the
interface without disabling hit testing. It measures the difference within
150 CSS pixels of the pointer, beyond 420 pixels and after leaving. The maximum
RGB channel change must reach 8/255 to count. The tests also check that the
probes avoid navigation controls, hit centres remain reachable, and Pause and
reduced motion disable the response. `comparison.jpg` shows the four active
probes and both controls. It includes a 4× difference view.

Run `python -B scripts/qa/journey.py /tmp/proximity.mp4 2 --proximity` for the
moving-clock visit at 25 fps using the local production preview on port 3000. A small ring indicates the browser pointer on the
recording. Measure real-time frame pacing separately with the production build.

For a close-up with only the free pointer moving, run
`python -B scripts/qa/response.py /tmp/response.mp4`. It crops the same
1280 × 800 browser view to the crystal and the two bundles, using 25 fps.

## Illustrated selection

Run `python scripts/qa/briefs.py --preview http://localhost:4173 --out /tmp/illustrated`
to select every view at four sizes. The report covers the three Snetor views and 16 illustrated cases. It checks
the four client marks, both processing times, all three priority choices,
the mobile targets and the visible rounded surfaces, then measures the space below the outcome and visual in CSS pixels. It also checks focus, image decoding, zoom,
the hackathon sequence, keyboard scrolling and period controls. The desktop and
phone runs save a screenshot for each selection. Use a fresh output directory.

Run `python scripts/qa/journey.py /tmp/selection.mp4 1 --cases` with the development
server on port 5173 for the guided tour of Azure and the two hackathons. Chromium supplies
the pixels, while a controlled clock advances the visit at 25 frames per second.

For the Spanish and French cases and the cross-language browser history test, run

```sh
python scripts/qa/briefs.py --preview http://localhost:4173/es/ --out /tmp/ilustraciones
python scripts/qa/briefs.py --preview http://localhost:4173/fr/ --out /tmp/illustrations-fr
python scripts/qa/languages.py --preview http://localhost:4173 --out /tmp/core-languages
```

The live switch must preserve the camera, selected case, open gallery and GitHub year.
The harness checks deep links in both directions, including Back after the language and path change.
It also exercises native navigation without JavaScript and the plain reader without WebGL.

## Interpret the results

**Capture.** The nine views are the closed sculpture, the open facets, the central profile and the six chapters. Each receives a PNG at 1440 × 900, 768 × 1024, 390 × 844 and 320 × 640. Check the four contact sheets for framing and legibility. The runner verifies the original canvas remains mounted, the reader and page fit horizontally, only the requested section is visible and the conventional menu is hidden. Each visible facet and numbered control needs a name, a target of at least 24 CSS pixels per side and a centre that receives pointer hits. Reduced motion keeps each capture stable.

**UX.** Reading tests scroll only inside the open chapter. At all four sizes the suite checks that the active row and pressed piece correspond at the reading line, accounting for the scroll limit near the end. Separate keyboard and emulated touch sessions enter six chapters and the profile and select all 19 views. Checks cover labels, detail expansion, focus on return, certifications, native links, history, reload, viewport changes, reduced motion and pause. Gestures include mouse drag, wheel, touch drag, pinch and keyboard rotation. The context-loss test reports extension support and checks restoration where possible. New contexts test the native HTML with JavaScript or canvas disabled. No external link is followed.

Edition V replaces the separate theatre and detail dialogs with direct control over the sculpture and an inline reader. Run `hold.py` separately with animation enabled. It tests press, partial lift, reversal, release, completed opening, Escape, help and canvas identity on desktop and a touch emulator.

**Performance.** The sampler records 1440 × 900 and 390 × 844 at DPR 1 via loopback, without network throttling. After 2.2 seconds of warm-up, each phase lasts the requested number of seconds. Both sizes cover rest, orbit, zoom and opening into the facets. Desktop also includes a continuous free pointer sweep immediately after rest. Opening includes the remaining time at rest. The report includes raw frame intervals, median, nearest-rank p95, intervals over 50 ms, canvas buffer changes, renderer and layout shifts. Thresholds are 55 fps on desktop and 30 fps on mobile, LCP 2500 ms and CLS 0.1. A null metric means no observation. Browser animation callbacks cannot establish physical GPU rendering time, field vitals or INP.

Pass `--baseline http://localhost:4180` for a separately served earlier build. Capture produces paired first views. Performance records the earlier design's idle and vertical scroll workloads without applying candidate thresholds. Only the idle workload is shared.

**Timeline.** The isolated 821 × 792 canvas uses seed 63, time 2 and high quality. Eleven forward poses are checked in reverse using exact RGB hashes. With `--film`, the runner samples 101 positions, then encodes them forward and backward at 20 fps. Add `--reference /tmp/core-review-01` to a later timeline run on the same environment for pixel comparisons. A mismatch saves a difference PNG and fails the check. Browser version, GPU, canvas dimensions, quality and seed must match.

Run `node scripts/qa/movement.mjs` to sample each of the seven moving pieces at 1,001 equally spaced positions. The script reports peak angular steps in radians, changes in those steps and finite differences for translation and scale. The spacing is half a Blender frame. These measurements describe the baked choreography independently of interactive timing.

## Review the films

With the development server running on port 5173, choose fresh output paths.

```sh
python scripts/qa/journey.py /tmp/Parcours.mp4
python scripts/qa/cinema.py /tmp/Metamorphose.mp4
python scripts/qa/continuity.py /tmp/Metamorphose.mp4 /tmp/core-continuity
```

The guided visit records the live DOM and WebGL canvas at 1280 × 800 and 25 fps using a virtual clock. It follows rotation, zoom, lifting, selecting Snetor and Hackathons, then opening Certifications. The proximity tour ends on the profile after a live switch into Spanish. A cursor marks pointer events in the recording. The motion study follows all 501 Blender frames at 1280 × 720 and 25 fps with the sculpture clock advancing. Use these films to inspect motion, attachments and light. Measure real-time cadence in the separate performance run.

Open `review.jpg` to inspect five consecutive frames around each marked frame of the motion study. Frames start at zero. The script analyses a 320-pixel-wide downsample and reports the two largest non-adjacent peaks of each signal. For centre and full-frame luma it measures the absolute deviation from the mean of the two neighbouring frames. The central square is 20% of the shorter dimension. The light centroid uses weights clipped between luma 53 and 171. Its distance from the midpoint of the two neighbours is given in source pixels. The last measure compares the larger adjacent mean absolute pixel change with its local median. The raw series is in `report.json`.

Reflections, redistribution of highlights, fast turns and compression can all cause peaks. Inspect the marked intervals visually. These signals do not track individual knots. Automated tests leave artistic quality, assistive technology and physical touch hardware for manual evaluation.

## Keep an offline copy

After `npm run build`, run these commands from the repository root. Choose unused output paths.

```sh
node scripts/qa/portfolio.mjs /tmp/Portfolio.html
node scripts/qa/studio.mjs /tmp/Diaphragme.html
```

The first file embeds all three languages, the images, styles, fonts, scripts and logos. Run `python scripts/qa/offline.py /tmp` to test Portfolio.html in an offline context. The second isolates the sculpture for frame-by-frame review. Both files work without a server in a browser that allows local HTML and WebGL2. The external portfolio links still need a network connection. Neither review file belongs in dist.

To compare two 501-frame motion studies on Linux, put the older film first and specify a new output path. The script uses FFmpeg with drawtext, the installed Cormorant Garamond font and system DejaVu Sans.

```sh
sh scripts/qa/compare.sh /tmp/V.mp4 /tmp/Metamorphose.mp4 /tmp/Comparaison.mp4
```

For an optical comparison in development, use `/?time=2&q=high`, `/?time=2&q=balanced` and `/?time=2&q=low` with reduced motion disabled. The pause control restores full detail. The shipped app sets the level automatically.

## Inspect the moving fibres and stone

Use a development server in a separate terminal. Choose new output paths for each run.

```sh
python scripts/qa/alive.py --dev http://localhost:5173 --out /tmp/idle-study --swiftshader
python scripts/qa/alive.py --dev http://localhost:5173 --out /tmp/adjacent --step 0.016666667 --samples 9 --swiftshader
python scripts/qa/alive.py --out /tmp/late-study --start 3599.8 --samples 7 --step 0.066666667 --quality balanced --swiftshader
python scripts/qa/pulse.py /tmp/Pulsation.mp4
```

The first run uses thirteen times, from 2 to 5 seconds at quarter-second intervals. Each sample has three passes. The first captures the complete scene, the second removes everything except the ribbon meshes, and the third uses white centrelines with a width of 1.44 pixels. The masks exclude a disk around the central stone. The diagnostic avoids counting a travelling spark or a change of brightness as a change of ribbon position.

For consecutive masks, turnover is the number of pixels present in just one frame divided by the number present in either frame. The luma test compares the inner 46 percent of the projected stone radius. The live page is checked separately for pause and resume. The second command samples adjacent sixtieths of a second. The third inspects the medium setting around the one-hour mark with synthetic clock values. These commands do not measure real-time frame rate.

The silent 24-second study uses the WebGL renderer at 1440 × 900. For six seconds the camera and gesture inputs stay still. The scripted movement then changes distance, orientation and degree of unfolding. Frames are sampled at 60 Hz and encoded offline. The film is separate from the website and from performance testing.

In the standalone study select one of eight poses and switch on **Matière seule**. This pins the pose and lets the light and strands keep moving. Pause freezes both clocks. Drag to turn, use wheel or pinch to zoom, and double-click to reset. When the canvas has focus, arrow keys rotate the view. With focus on a cue or the frame control, Left and Right step through the score. A reduced-motion preference starts both clocks paused.

Check the study offline at four sizes, including short landscape. The test records the held pose, verifies pause, turns and resets the camera, steps through a pose and reverses the timeline.

```sh
python scripts/qa/study.py /tmp/Diaphragme.html /tmp/study-screens
```

For a separate rendering cost check, run the following command on an idle machine.

```sh
python scripts/qa/render.py --out /tmp/renderer.json --swiftshader
```

The probe discards four warm-up frames per quality level, then cycles through four poses four times. It reports viewport width, level, buffer, draw counts, median submission time and median total milliseconds through a one-pixel synchronous readback. The latter includes driver overhead and stalls the pipeline deliberately. It cannot isolate GPU time or predict interactive frame rate. The app does not perform this readback.

## Review the VII transitions

With the development server running on port 5173, use fresh paths for each output. Close other jobs for the separate real-time performance run.

```sh
python scripts/qa/bends.py --out /tmp/Trajets-180.json --frames 180
python scripts/qa/bends.py --out /tmp/Trajets-0.json
python scripts/qa/interrupt.py --out /tmp/Interruptions.json
python scripts/qa/crossings.py /tmp/Traversee.mp4
python scripts/qa/continuity.py /tmp/Traversee.mp4 /tmp/continuity
python scripts/qa/passages.py --out /tmp/after --verify
python scripts/qa/passages.py --mobile --out /tmp/phone --verify --every 10
```

The projection probe uses the actual scene transforms, 18 unique cut vertices and the centre of each stone. It updates the matrices without rasterization. The camera, timeline and layout move. The optical time stays at 2 s, without pointer, focus or impulses. Values include vertices of hidden pieces. The first, second and third finite differences are in CSS pixels per frame, per frame squared and per frame cubed. A run with 180 intervals assigns every route three seconds at 60 Hz. The default uses the edition's own durations rounded to the closest frame. The old implementation uses its original duration formula.

For a comparison, serve VI separately on port 5177 and rerun bends.py twice with --dev http://localhost:5177 and different output paths. The old version predates the new interface checks. Capture the old controls without --verify, then combine the two full studies.

```sh
python scripts/qa/passages.py --dev http://localhost:5177 --out /tmp/before
sh scripts/qa/passages.sh /tmp/before /tmp/after /tmp/Comparaison.mp4
```

The two 21-second recordings use the same five mouse actions at the same times. The desktop film contains 630 actual browser screenshots, including the reader and controls. The optional interval on mobile limits saved JPEGs while sampling the DOM every step. The interruption probe uses a virtual clock and mouse input at two sizes. It releases a moving lift, reverses with Escape and changes direction again with Enter. The centred 16-second study uses the live motion controller, with the editorial offset removed and a scripted viewing angle. Neither offline film measures real-time frame rate.

### Reversing after a complete orbit

With the site running, the next test opens the network and turns it by 6.24 radians with the keyboard. It starts a reset with Home, waits 150 ms, then presses Escape before the glide has settled. The camera angle must remain within 0.05 radians of the neutral position during the next 120 samples. The production version exposes the angle in the stage dataset. The dev version also records the expansion of the network.

```sh
python scripts/qa/orbit.py --out /tmp/rotation-dev
python scripts/qa/orbit.py --url http://localhost:4173 --out /tmp/rotation-preview
```

The optional --baseline switch is for the earlier VII revision with the interrupted reset issue. It requires the erroneous unwrapped angle to be reproduced.

### Compare the motion at the same duration

Use the VI and VII development servers from the previous section. Run these commands from the VII source directory. Use an FFmpeg build with the drawtext filter. The shell script accepts SERIF and SANS environment variables for local font file paths.

```sh
python scripts/qa/slow.py --dev http://localhost:5177 /tmp/slow-VI.mp4
python scripts/qa/slow.py /tmp/slow-VII.mp4
sh scripts/qa/slow.sh /tmp/slow-VI.mp4 /tmp/slow-VII.mp4 /tmp/Ralenti.mp4
```

The four movements each take 180 intervals at 60 Hz. At each end the study holds the pose for a quarter second. The fibres and glass keep their own clock. Each rendered frame is shown once at 30 fps. Both lenses are centred with no editorial offset or external camera turn. Use Comparaison.mp4 for the real page layout and timings.

## Print and contact

Run `python scripts/qa/print.py --preview http://localhost:4173 --out /tmp/print`.
Chromium prints the complete portfolio once from each of the three language URLs. Poppler's
`pdftotext`, when available, checks the page breaks and the presence of the contact,
both employers, the hackathons, credentials, GitHub and Azure. The DOM check
confirms the print job leaves the reader in the same chapter with its details closed.
