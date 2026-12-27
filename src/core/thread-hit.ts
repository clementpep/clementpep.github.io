import { Vector3, type PerspectiveCamera } from "three";
import type { fibres } from "./fibres.ts";
import { clamp, mix } from "./motion.ts";
import { ease } from "./pose.ts";

const { sin, cos, sqrt } = Math;
const peer = [0, 2, 4, 1, 6, 3, 7, 5];

// Sound only. Project a sparse set of the brightest real guides, on demand.
// Reading even one pixel back from the canvas would stall the WebGL queue.
// The endpoints match flow() and strokeField() in fibres.ts, without any
// of the surface, illumination, spark or normal calculations.
export function threadProbe(
  lines: ReturnType<typeof fibres>,
  camera: PerspectiveCamera,
) {
  const { ribbons, uniforms: U, silk } = lines;
  const phase = ribbons.geometry.getAttribute("phase");
  const detail = ribbons.geometry.getAttribute("detail");
  const stride = silk.image.width,
    guides = silk.image.data!;
  // Twenty spans retain the main waves while using one in four guide points.
  const samples = 20;
  const picks = new Int32Array(28);
  const segments = new Float32Array(silk.image.height * samples * 4);
  const eye = new Vector3(),
    delta = new Vector3();
  let rows = 0;
  let stamp = -1,
    count = 0,
    range = -1;

  function project(width: number, height: number) {
    const draw = ribbons.geometry.drawRange;
    if (range !== draw.count) {
      // The detail tier changes both the available rows and their stride.
      range = draw.count;
      picks.fill(-1);
      rows = Math.min(
        silk.image.height,
        draw.count / (6 * (draw.start ? 32 : stride - 1)),
      );
      for (let row = 0; row < rows; row++) {
        const i = 2 * row * stride;
        const plume = detail.getW(i),
          prev = picks[plume]!;
        if (prev < 0 || phase.getW(i) > phase.getW(prev)) picks[plume] = i;
      }
    }
    const t = U.clock.value * 0.58,
      v = U.velocity.value,
      impulse = U.impulse.value;
    const spread = U.spread.value,
      open = U.open.value,
      twine = U.twine.value;
    const atlas = U.atlas.value,
      tension = U.tension.value;
    const anchor = U.anchor.value,
      sight = U.sight.value,
      slip = U.slip.value;
    count = 0;
    for (let row = 0; row < rows; row++) {
      const i = 2 * row * stride,
        plume = detail.getW(i);
      // Preserve every plume, plus the luminous outliers in a dense bundle.
      if (picks[plume] !== i && phase.getW(i) < 0.45) continue;
      const id = phase.getY(i),
        depth = detail.getY(i),
        salt = phase.getZ(i);
      if (id === 7 && atlas >= 0.9) continue;
      const link = plume >= 14,
        k = plume % 7;
      const side = plume % 14 >= 7 ? 1 : -1,
        wave = salt * 6.28;
      const bind = link ? U.web.value : U.binding.value;
      const coupling = bind * (1 - bind);
      const origin = anchor[id]!;
      if (link) {
        delta.copy(anchor[peer[id]!]!);
        if (id === 6) delta.lerp(anchor[5]!, ease(0.15, 0.94, atlas));
      } else delta.set(0, 0, 0);
      delta.sub(origin);
      const length = sqrt(delta.x * delta.x + delta.y * delta.y);
      const slack = ease(0.04, 1.3, delta.length());
      const norm = 1 / sqrt(0.0676 + length * length);
      const px = -delta.y * norm,
        py = delta.x * norm;
      let ax = 0,
        ay = 0,
        previousVisible = false;
      for (let j = 0; j <= samples; j++) {
        const u = j / samples;
        // The unbound tips fade to black before the end of the guide.
        if (bind < 0.05 && u > 0.9) break;
        const arc = sin(u * Math.PI),
          wave2 = sin(u * Math.PI * 2);
        const phase0 = u * 6.4 - t * 3.35 + side * 0.72 + depth * 0.23;
        const breath = sin(phase0) + 0.32 * sin(phase0 * 1.83 + k * 0.3);
        const radius = u - 1.27 * (1 - impulse) + 0.135;
        const echo = (impulse * (1 - impulse) * 4) / (1 + 85 * radius * radius);
        const tide = U.heartPhase.value - 8.8 * u - 0.29 * k + 0.38 * side;
        const undertow = 5.6 * u - 0.62 * t + side * 1.73 + 0.27 * k;
        const train = sin(tide + 0.42 * cos(undertow) + 0.24 * depth);
        const eddy = sin(14.2 * u - t * 2.83 + 0.53 * k + side + depth * 0.4);
        const wind = 6.9 * u + id * 0.91 + depth * 0.46 - t * 1.55 + v * 0.63;
        let x = 0,
          y = 0,
          z = 0;
        // Free guide, extended, coiled or drawn towards its socket.
        if (bind < 1) {
          // One RGBA texel per undistorted centre point.
          const index = 4 * (row * stride + Math.round(u * (stride - 1)));
          const gx = guides[index]!,
            gy = guides[index + 1]!,
            gz = guides[index + 2]!;
          const amp = ease(0, 0.26, u),
            wrap = u * 8.6 + k * 2.35 - t * 1.91 + v * u * 2.45;
          const helix =
            amp * ((0.18 + 0.36 * u) * depth + 0.062 * sin(2 * wave));
          const angle =
            amp *
            (0.48 * sin(undertow) +
              0.24 * sin(tide * 0.73 + depth * 0.14) +
              0.13 * v);
          const sy = gy - 0.258 * gx,
            sz = gz + 0.03;
          const strength = amp * (0.92 + 0.19 * cos(k + u * 4));
          x =
            gx +
            strength * side * (0.138 * cos(undertow) + 0.083 * train) +
            amp *
              (sin(7 * u + t * 0.66 + k) * 0.15 +
                0.065 * cos(11 * u + wave - t * 0.5));
          y =
            0.258 * gx +
            sy * cos(angle) -
            sz * sin(angle) +
            strength * (0.207 * train + 0.072 * eddy) +
            amp *
              (sin(10 * u - t * 1.73 + wave) * 0.041 +
                0.105 * sin(u * 6 + t * 1.42 + k * 1.83) +
                U.mouse.value * 0.15 * cos(wave)) +
            cos(wrap) * helix;
          z =
            -0.03 +
            sz * cos(angle) +
            sy * sin(angle) +
            strength * (0.28 * cos(tide) + 0.132 * eddy) +
            0.185 * amp * cos(8 * u + t * 1.15 + k) +
            sin(wrap) * helix;
          const dx = (0.39 + u * 4.3) * side;
          const dy =
            0.26 * dx +
            (k - 3) * 0.085 +
            depth * 0.12 +
            0.149 * sin(u * 8 + k - t * 1.74) +
            0.105 * train;
          const stretch = tension * 0.9,
            wake = U.ember.value * ease(0.03, 0.54, u);
          const oy =
            (0.28 + 0.032 * k) * sin(u * 8.6 + 0.31 * k - t * 1.03) * side +
            depth * (0.18 + 0.45 * u) +
            (k - 3) * 0.124 * u;
          const socket = 1 - ease(0, 0.85, u),
            start = open * (1 - amp),
            swing = amp * (1 - 0.77 * tension);
          x =
            mix(mix(x, dx, stretch), dx, wake) +
            origin.x * socket -
            mix(gx, dx, stretch) * start;
          y =
            mix(mix(y, dy, stretch), oy, wake) +
            origin.y * socket -
            mix(gy, dy, stretch) * start +
            swing * (0.18 * breath + 0.12 * echo * side);
          z =
            mix(
              mix(z, depth * 0.47, stretch),
              depth * 0.8 + sin(wrap) * 0.22,
              wake,
            ) +
            origin.z * socket -
            mix(gz, depth * 0.47, stretch) * start +
            swing * (0.39 * cos(phase0) + 0.41 * side * v);
          const fold = open * (1 - spread) * 0.79;
          const curve =
            arc *
              (0.49 * depth + 0.41 * cos(id * 3 + t * 0.88) + 0.202 * train) +
            0.138 * wave2 * sin(k + t * 1.91);
          const roll = arc * (0.74 + 0.28 * depth);
          x = mix(
            mix(x, origin.x + side * u * 3.1, fold),
            mix(origin.x, side * (3.25 + salt * 0.65), u),
            twine * 0.89,
          );
          y = mix(
            mix(y, origin.y + u * 0.48 * side + curve, fold),
            mix(origin.y, 0.23 * side, u) + roll * sin(wind),
            twine * 0.89,
          );
          z = mix(
            mix(z, origin.z + depth * 0.53 * u, fold),
            mix(origin.z, depth * 0.3, u) + roll * cos(wind),
            twine * 0.89,
          );
        }
        // Bridges follow both moving endpoints as the atlas unfolds.
        if (bind > 0) {
          const turn =
            0.23 * cos(id * 2.7) +
            depth * 0.29 +
            0.069 * sin(wave + u * 8 - t * 0.52);
          const bow = U.curlAmount.value * arc * Math.min(1.7, length);
          const fan =
            (link ? -0.2 : 0.15) * length +
            (0.32 + 0.145 * sin(5 * u - t * 1.93 + id * 0.59)) * depth;
          const bend =
            arc *
              slack *
              (0.203 * sin(tide * 0.94 + id * 0.72) +
                0.109 * eddy +
                0.056 * cos(tide * 1.75 + wave)) +
            (arc * turn + 0.086 * wave2 * cos(id * 0.9 + t * 1.32)) *
              (0.48 + 0.92 * spread) +
            bow * (link ? 0.17 : 0.395) +
            arc * (0.077 * breath + 0.095 * v + 0.11 * echo + atlas * fan);
          const lift =
            arc * slack * (0.32 * cos(tide + 0.42 * id) + 0.15 * train) +
            bow * 0.17 +
            arc *
              (depth * 0.43 +
                0.16 * cos(u * 5 + t) +
                0.13 * cos(wind) +
                0.2 * v +
                atlas * 0.44 * cos(phase0 + id));
          const coil = twine * arc * (0.38 + 0.09 * depth);
          const join =
            bind +
            coupling *
              (0.78 * (0.5 - u) +
                0.26 * sin(id * 1.78 + side * 0.6) +
                0.14 * depth);
          const swing = 6.28 * bind - 3.5 * u + 0.46 * id + side * 0.66;
          const sweep = arc * coupling * (0.92 * sin(swing) + 0.37 * depth);
          x = mix(x, origin.x + delta.x * u + px * bend, join) + px * sweep;
          y =
            mix(
              y,
              origin.y + delta.y * u + py * bend + coil * sin(wind),
              join,
            ) +
            py * sweep;
          z =
            mix(z, origin.z + delta.z * u + lift + coil * cos(wind), join) +
            arc * coupling * (1.55 * cos(swing) + 0.47 * side);
        }

        // Local attraction is applied in view space, before projection.
        eye.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
        if (sight.w > 0) {
          const span = Math.max(0.001, -eye.z * sight.z);
          const dx =
            (eye.x + eye.z * sight.x) / span + slip.x * (0.32 + 0.23 * depth);
          const dy =
            (eye.y + eye.z * sight.y) / span + slip.y * (0.32 + 0.23 * depth);
          const fall = 1 - dx * dx - dy * dy;
          if (fall > 0) {
            const grip =
              span *
              sight.w *
              fall *
              fall *
              ease(0, 0.16, u) *
              (1 - bind * ease(0.82, 1, u));
            const pull = 0.52 + 0.12 * depth,
              roll = 0.19 * side + 0.14 * depth,
              drag = 0.27 - 0.09 * depth;
            eye.x += grip * (-dx * pull - dy * roll + slip.x * drag);
            eye.y += grip * (-dy * pull + dx * roll + slip.y * drag);
            eye.z += grip * (0.13 + 0.072 * depth);
          }
        }
        eye.applyMatrix4(camera.projectionMatrix);
        const bx = width * (1 + eye.x) * 0.5,
          by = height * (1 - eye.y) * 0.5;
        const visible = eye.z >= -1 && eye.z <= 1;
        if (previousVisible && visible) {
          segments[count++] = ax;
          segments[count++] = ay;
          segments[count++] = bx;
          segments[count++] = by;
        }
        previousVisible = visible;
        ax = bx;
        ay = by;
      }
    }
  }

  // Multiple input events can see the same rendered frame. Reuse its
  // projected segments and measure the shortest distance in CSS pixels.
  return (
    x: number,
    y: number,
    width: number,
    height: number,
    frame: number,
  ) => {
    if (!frame || !(x >= 0 && y >= 0 && x < width && y < height)) return 0;
    if (stamp !== frame) {
      project(width, height);
      stamp = frame;
    }
    const radius = clamp(Math.min(width, height) * 0.014, 8, 14);
    let best = radius * radius;
    for (let i = 0; i < count; i += 4) {
      const ax = segments[i]!,
        ay = segments[i + 1]!,
        bx = segments[i + 2]!,
        by = segments[i + 3]!;
      if (
        x + radius < Math.min(ax, bx) ||
        x - radius > Math.max(ax, bx) ||
        y + radius < Math.min(ay, by) ||
        y - radius > Math.max(ay, by)
      )
        continue;
      const dx = bx - ax,
        dy = by - ay;
      const k = clamp(
        ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 0.0001),
        0,
        1,
      );
      const ux = x - ax - k * dx,
        uy = y - ay - k * dy;
      best = Math.min(best, ux * ux + uy * uy);
    }
    return 1 - ease(0, radius, sqrt(best));
  };
}
