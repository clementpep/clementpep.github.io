import type { Proximity } from './proximity.ts';
import { ease } from './pose.ts';

export const TAU = Math.PI * 2;
export const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));
export const mix = (x: number, y: number, t: number) => x + (y - x) * t;
export const nearestTurn = (a: number) => Math.round(a / TAU) * TAU;

// Begin and end the radial response at rest, including the delayed leaves.
export function leafWave(remaining: number, index: number) {
  if (remaining === 0) return 0;
  const phase = 1 - remaining;
  const envelope = ease(0, 0.13, phase) * ease(0, 0.11, remaining);
  return remaining * envelope * Math.sin(phase * 7.7 - index * 0.23);
}

// Closed-form integration of a critically damped spring, in seconds.
// No fixed-step simulation. Drag, release, interruption and keyboard nudges
// all preserve the instantaneous derivative.
export class Spring {
  speed = 0;
  target: number;
  value: number;
  constructor(value = 0) {
    this.value = value;
    this.target = value;
  }
  set(x: number) {
    this.value = this.target = x;
    this.speed = 0;
  }
  follow(dt: number, rate: number) {
    const d = this.value - this.target;
    const c = this.speed + rate * d;
    const e = Math.exp(-rate * dt);
    this.value = this.target + (d + c * dt) * e;
    this.speed = (this.speed - c * rate * dt) * e;
    if (Math.abs(this.value - this.target) + Math.abs(this.speed) < 0.00001)
      this.set(this.target);
  }
}

// The atlas is a physical expansion of the project's network pose, not a
// separate set of meshes. Unfold it after the blades pass through the braid.
export type View = { p: number; atlas: number; page: number };
export type Look = View & {
  proximity?: Proximity;
  activity?: number;
  zoom: number;
  spin: number;
  velocity: number;
  impulse: number;
};
export const seed: View = { p: 0, atlas: 0, page: 0 };
export const atlas: View = { p: 0.62, atlas: 1, page: 0 };
// The same route can be travelled in both directions. Allocate extra time to
// the breakout, the crossing of the two crowns and the inward spiral. The
// derivatives of this time map are continuous through the ends of each zone.
export function smooth(a: number, b: number, x: number) {
  const z = clamp((x - a) / (b - a), 0, 1);
  return z * z * z * (10 + z * (-15 + 6 * z));
}
function scoreTime(p: number) {
  return (
    p +
    0.091 * smooth(0.137, 0.358, p) +
    0.089 * smooth(0.378, 0.634, p) +
    0.052 * smooth(0.602, 0.819, p) +
    0.14 * smooth(0.761, 1.047, p)
  );
}
function coordinate(a: number, b: number, u: number) {
  if (a === b) return a;
  const target = mix(scoreTime(a), scoreTime(b), u);
  // Strictly increasing, with slope >= 1. Bisection keeps the path inside
  // its two endpoints even very close to a stationary pose.
  let lo = Math.min(a, b),
    hi = Math.max(a, b);
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) * 0.5;
    if (scoreTime(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}
export function travelTime(a: View, b: View) {
  const length = Math.abs(scoreTime(b.p) - scoreTime(a.p));
  // Let the first reveal breathe. Once reading, keep each leg of the
  // round trip short without changing the route or the easing curve.
  if (!a.page && !b.page) return 1.4;
  return Math.min(1.08, 0.58 + 0.63 * length);
}

// Interpolate in position along a route, independently of time. The fan
// crosses first, the outer ring opens last. Reading space travels with the
// glass, so a return passes through the very same compositions.
export function along(from: View, to: View, s: number): View {
  if (s <= 0) return from;
  if (s >= 1) return to;
  if (to.atlas > from.atlas) return along(to, from, 1 - s);
  const p = coordinate(from.p, to.p, s);
  const length = Math.abs(to.p - from.p);
  const release = 0.95 - 0.5 * smooth(0.05, 0.62, length);
  const ring = smooth(0, release, s);
  const page =
    from.page === to.page
      ? from.page
      : mix(
          from.page,
          to.page,
          from.atlas > 0 ? smooth(0.015, 0.94, s) : smooth(0, 1, s),
        );
  return { p, atlas: mix(from.atlas, to.atlas, ring), page };
}

// Integral of smoothstep, extended by a constant-speed segment. Acceleration
// vanishes at both ends of a ramp. This avoids stacking slow eases across
// multiple Blender poses, followed by a sudden sprint through the middle.
function ramp(t: number, d: number) {
  if (t <= 0) return 0;
  if (t >= d) return t - d * 0.5;
  const u = t / d;
  return d * u * u * u * (1 - 0.5 * u);
}
const shoulder = 0.18;
export function transition(from: View, to: View, phase: number) {
  if (phase <= 0) return from;
  if (phase >= 1) return to;
  return along(
    from,
    to,
    (ramp(phase, shoulder) - ramp(phase - 1 + shoulder, shoulder)) /
      (1 - shoulder),
  );
}
const same = (a: View, b: View) =>
  a.p === b.p && a.atlas === b.atlas && a.page === b.page;

// A single route owns the clock for glass, camera and reader. At release
// or reversal integrate the current velocity into the new travel, instead
// of cutting to a fresh ease at zero speed.
export class Passage {
  view = seed;
  progress = 1;
  distance = 0;
  speed = 0;
  private first = seed;
  private last = atlas;
  private elapsed = 0;
  private duration = 0;
  private start = 0;
  private goal = 0;
  private incoming = 0;
  private cruise = 0;
  private attack = 0;
  private decay = 0;
  private carry: null | ((seconds: number) => View) = null;

  scrub(amount: number, velocity: number) {
    this.first = seed;
    this.last = atlas;
    this.carry = null;
    this.distance = clamp(amount, 0, 1);
    this.speed = velocity;
    this.view = along(seed, atlas, this.distance);
  }

  go(target: View, instant = false, minimum = 0) {
    if (instant || (same(this.view, target) && !this.speed)) {
      this.first = this.view = target;
      this.last = target;
      this.progress = 1;
      this.distance = this.speed = 0;
      this.carry = null;
      return;
    }
    const a = this.first,
      b = this.last,
      x = this.distance,
      v = this.speed;
    const source = this.view;
    if (!this.carry && (same(target, a) || same(target, b))) {
      this.goal = same(target, b) ? 1 : 0;
    } else {
      const prior = this.carry,
        time = this.elapsed;
      this.carry = null;
      if (v !== 0 || prior) {
        const coast =
          v === 0
            ? 0.19
            : Math.min(0.27, (1.8 * (v > 0 ? 1 - x : x)) / Math.abs(v));
        const sample = (t: number) => {
          const drift = t - ramp(t, coast);
          return along(prior?.(time + drift) ?? a, b, x + v * drift);
        };
        const end = sample(coast);
        this.carry = (t) => (t < coast ? sample(t) : end);
        this.first = end;
      } else this.first = source;
      this.last = target;
      this.distance = this.speed = 0;
      this.goal = 1;
    }
    this.start = this.distance;
    this.incoming = this.speed;
    this.progress = this.elapsed = 0;
    const gap = Math.abs(this.goal - this.start);
    const duration = (this.duration = Math.max(
      minimum,
      0.34,
      travelTime(this.first, this.last) * gap ** 0.83,
    ));
    const limit = this.speed > 0 ? 1 - this.start : this.start;
    const moving = this.speed !== 0;
    this.attack = moving
      ? Math.min(0.29, 0.38 * duration, (1.65 * limit) / Math.abs(this.speed))
      : duration * shoulder;
    this.decay = duration * shoulder;
    this.cruise =
      (this.goal - this.start - this.speed * this.attack * 0.5) /
      (duration - (this.attack + this.decay) * 0.5);
  }

  advance(dt: number) {
    if (this.progress === 1) return;
    const t = (this.elapsed = Math.min(this.duration, this.elapsed + dt));
    this.progress = t / this.duration;
    if (t === this.duration) {
      this.speed = 0;
      this.distance = this.goal;
      this.view = this.goal ? this.last : this.first;
      this.carry = null;
      return;
    }
    const out = t - this.duration + this.decay;
    this.distance =
      this.start +
      this.incoming * t +
      (this.cruise - this.incoming) * ramp(t, this.attack) -
      this.cruise * ramp(out, this.decay);
    this.speed =
      mix(
        this.incoming,
        this.cruise,
        this.attack ? ease(0, this.attack, t) : 1,
      ) -
      this.cruise * ease(0, this.decay, out);
    this.view = along(this.carry?.(t) ?? this.first, this.last, this.distance);
    if (t >= 0.27) this.carry = null;
  }
}
