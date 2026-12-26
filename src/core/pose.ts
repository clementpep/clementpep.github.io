import { leaves, cameraTrack, weave } from './tracks.ts';
export const stops = [0, 0.18, 0.38, 0.62, 0.82, 1];

export function ease(a: number, b: number, x: number) {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

// Solve the tridiagonal system for a clamped, C² spline once per track.
// Adjacent cubic segments share velocity and acceleration at every Blender
// sample. Zero endpoint speeds match the initial and final resting poses.
function smoothTrack(values: number[], stride: number) {
  const end = values.length - stride;
  const speed = new Float64Array(values.length);
  const inverse = new Float64Array(values.length / stride);
  for (let i = stride, k = 1; i < end; i += stride, k++) {
    const inv = 1 / (4 - inverse[k - 1]!);
    inverse[k] = inv;
    for (let j = i; j < i + stride; j++)
      speed[j] =
        (3 * (values[j + stride]! - values[j - stride]!) - speed[j - stride]!) *
        inv;
  }
  for (let j = end - 1; j >= stride; j--)
    speed[j] =
      speed[j]! - inverse[Math.floor(j / stride)]! * speed[j + stride]!;
  // The equivalent quintic Hermite form also lets a held sample meet
  // its neighbours with exactly zero speed and acceleration. Everywhere
  // else its fourth and fifth coefficients cancel to the original cubic.
  const acceleration = new Float64Array(values.length);
  for (let j = stride; j < end; j++) {
    acceleration[j] =
      6 * (values[j + stride]! - values[j]!) -
      4 * speed[j]! -
      2 * speed[j + stride]!;
  }
  for (let j = 0; j < end; j++) {
    if (values[j] === values[j + stride]) {
      speed[j] = speed[j + stride] = 0;
      acceleration[j] = acceleration[j + stride] = 0;
    }
  }
  return { values, stride, speed, acceleration };
}
const motion = leaves.map((track) => smoothTrack(track, 8));
const camera = smoothTrack(cameraTrack, 4);
// Timing channels can have long plateaux. A shape-preserving Hermite
// derivative keeps the bindings exact and the transfer strictly one-way.
function monotoneTrack(values: number[], stride: number) {
  const speed = new Float64Array(values.length);
  for (let j = stride; j < values.length - stride; j++) {
    const before = values[j]! - values[j - stride]!;
    const after = values[j + stride]! - values[j]!;
    if (before * after > 0) speed[j] = (2 * before * after) / (before + after);
  }
  return { values, stride, speed, acceleration: undefined };
}
const loom = monotoneTrack(weave, 6);

function at(
  {
    values,
    stride,
    speed,
    acceleration,
  }: ReturnType<typeof smoothTrack> | ReturnType<typeof monotoneTrack>,
  p: number,
) {
  const last = values.length / stride - 1;
  if (p >= 1) return (lane: number) => values[values.length - stride + lane]!;
  const f = Math.max(0, p * last),
    i = Math.floor(f),
    t = f - i;
  return (lane: number) => {
    const n = i * stride + lane;
    const a = values[n]!,
      b = values[n + stride]!;
    const u = speed[n]!,
      v = speed[n + stride]!;
    if (acceleration) {
      const d = b - a,
        x = acceleration[n]! * 0.5,
        y = acceleration[n + stride]! * 0.5;
      const c3 = 10 * d - 6 * u - 4 * v - 3 * x + y;
      const c4 = -15 * d + 8 * u + 7 * v + 3 * x - 2 * y;
      const c5 = 6 * d - 3 * u - 3 * v - x + y;
      return a + t * (u + t * (x + t * (c3 + t * (c4 + t * c5))));
    }
    return (
      a + t * (u + t * (3 * (b - a) - 2 * u - v + t * (2 * (a - b) + u + v)))
    );
  };
}
export function cameraPose(p: number) {
  const read = at(camera, p);
  return { x: read(0), y: read(1), z: read(2), roll: read(3) };
}
export function weavePose(p: number) {
  const read = at(loom, p);
  const channel = (i: number) => Math.min(1, Math.max(0, read(i)));
  return {
    binding: channel(0),
    perimeter: channel(1),
    curl: channel(2),
    transfer: channel(3),
    twine: channel(4),
    ember: channel(5),
  };
}
// Match the Blender velocity profile on channels driving the camera.
function unfold(a: number, b: number, x: number) {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return (
    u * u * u * (10 + u * (6 * u - 15)) + 7 * (u * (1 - u)) ** 3 * (1 - 2 * u)
  );
}
export function pose(p: number, i: number) {
  const read = at(motion[i]!, p);
  const lift = unfold(0.172, 0.375, p);
  const release = unfold(0.385, 0.616, p);
  const gather = unfold(0.883, 0.998, p);
  return {
    x: read(0),
    y: read(1),
    z: read(2),
    rx: read(3),
    ry: read(4),
    rz: read(5),
    size: read(6),
    depth: read(7),
    fan: lift * (1 - release),
    spread: release * (1 - gather),
    open: lift * (1 - gather),
  };
}
