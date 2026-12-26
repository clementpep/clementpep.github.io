# The Cognitive Core · motion layout

Blender 4.3.2 • 0–500 at 25 frames/s. Generate the editable **motion layout** with the rebuild command below. Its Workbench materials and fourteen Bézier splines are guides. The browser builds the refractive surfaces, moving highlights, strands and pulses. The production site requires neither Blender nor video.

## Edit and export

Use Blender's timeline markers at 0, 90, 190, 310, 410 and 500. Stone.00 is the central gem. Stone.01 to Stone.07 must keep their identity. Change the transform keys in the Graph Editor, or edit the handles of Guide.00 through Guide.13. Preserve positive scales and the closed start and end poses. Lens follows the origin in the browser. Edit its translation and the animated custom property roll in radians. X and Y are the image plane, positive Z faces the viewer.

From the repository root, export an edited Blender file and check continuity.

```sh
blender -b /path/to/edited.blend -t 2 --python-exit-code 1 -P scripts/blender/bake.py -- src/core/tracks.ts
npm test
npm run build
```

To reconstruct a fresh Blender layout and overwrite the browser tracks from the original key definitions, choose an unused absolute destination.

```sh
sh scripts/blender/rebuild.sh /tmp/new-core.blend
```

The exporter samples every five frames. The browser interpolates the keys at the current gesture or transition position. The runtime keeps the lens centred and adjusts distance for narrow screens. Idle rotation is local to the baked orientation. Blending the reverse faces requires retaining the Euler half turns in the motion curves.

## View and record

With npm run dev active, open /focus.html?play for a silent pass, /focus.html?p=0.38&time=2 for the fan or /focus.html?p=0.62&camera=-1 for another angle. These pages are excluded from dist. Follow scripts/qa/README.md for the test dependencies. With Chromium, FFmpeg and the dev server on port 5173 the following records the 501 frames from the real browser engine, with the idle clock running.

```sh
python scripts/qa/cinema.py /tmp/study.mp4
```

## Inspect the aperture

The additional marker at 450 sits inside the final act. The empty named Weave carries six editable animation channels. Binding keeps the spokes connected, perimeter controls the outer links, curl bends the spokes during closure and transfer controls the order of the inward pulses. Scrub frames 410 through 485 to see the motion. Change the values in the Graph Editor, then export again. The shape and luminosity of each pulse are calculated in the shader.

Open /studio.html locally for a transport with eight cue points. Use the horizontal slider or Left and Right for single frames. Shift moves ten frames at a time. Use Inverser to play backwards. Select Léger to compare the reduced mode. To make a standalone study with no network assets, supply a new file path to the following command.

```sh
node scripts/qa/studio.mjs /tmp/Diaphragme.html
```

The Vite production entry is unchanged. The studio, focus view and material lab stay out of dist.


## Inspect the braid

Use the marker at 250 between the open leaves and the network. The twine channel draws the two groups of strands into a braid as the leaves exchange depth. The ember channel reaches its maximum at 492, leaving a warm light at 500. Check these poses at /studio.html or in the standalone Diaphragme.html viewer. The browser adds a small camera correction around 142 and 250 to keep the outer tips in frame. In the portfolio, drag on the crystal or focus it and use the arrow keys to orbit. Home restores the viewing angle. The frame slider is available in the studio.

## Study the V movement

Scrub from 190 to 310. Each leaf rolls along a diagonal axis with a different delay for the translation. Pause around 360 to examine the travelling wave on the perimeter, then step through 410 to 485 to follow the inward spiral. Rotation angles are intentionally unwrapped so that the leaves can show their reverse side without jumping by a turn.

Run `node scripts/qa/movement.mjs` to sample 1,001 poses. In the first table each row gives the peak, its approximate frame and the corresponding stone. The rotation step is the angle in radians between consecutive quaternions. The next row measures the absolute change between consecutive angle steps. The camera, live fibres and touch response are independent of these two measurements.

## Edition VI

The base animation and guides remain editable in Cognitive-Core.blend. At runtime, src/core/fibres.ts bends and twists their cross sections and transports each luminous point on its own sampled guide. src/core/prism.ts computes the smaller eight-sided inclusion by ray intersection inside the central stone. src/core/mineral.ts generates the solid vein field. These effects use the live clock, independent of the Blender timeline. To review them at a fixed pose, enable **Matière seule** in the standalone study or use scripts/qa/alive.py.

## Edition VII

The opening, braid, travelling ring and inward spiral have new timing curves. The glide function broadens the velocity peak. The bell function gives a single excursion with stationary endpoints. The spatial samples are still taken five Blender frames apart. In src/core/pose.ts adjacent spatial segments share their first and second derivatives. Held spans have zero tangents and accelerations. Binding and transfer channels use a monotone interpolator to avoid overrun. The camera travels through the same baked coordinates, with a second layout adjustment for the interactive lens.

Use the 0, 90, 190, 310, 410 and 500 markers to compare against the previous edition. The time allocation of the interactive routes lives in src/core/motion.ts. The Blender frame slider in the standalone study deliberately uses source frames.
