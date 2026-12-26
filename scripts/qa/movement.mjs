import { pose, weavePose, cameraPose } from '../../src/core/pose.ts';
import { Euler, Quaternion } from 'three';
let steps = 1000;
let all = {};
const arr = Array.from({ length: steps + 1 }, (_, i) => i / steps);
function diff(a) {
  return a.slice(1).map((v, k) => v - a[k]);
}
const box = (n, V) => {
  let r = V.map(Math.abs),
    m = Math.max(...r);
  (all[n] ??= []).push([+m.toFixed(5), (r.indexOf(m) + 1) / 2]);
};
const centroid = (V) => Math.sqrt(V.reduce((a, x) => x ** 2 + a, 0) / V.length);
for (let i = 1; i <= 7; i++) {
  let P = arr.map((p) => pose(p, i));
  let or = P.map((v) =>
    new Quaternion().setFromEuler(new Euler(v.rx, v.ry, v.rz, 'ZYX')),
  );
  let vel = or.slice(1).map((q, i) => or[i].angleTo(q));
  box('rot', vel);
  box('drot', diff(vel));
  for (let k of ['x', 'y', 'z', 'size']) {
    let v = P.map((q) => q[k]);
    let d = diff(v);
    box(k, d);
    box('a' + k, diff(d));
    box('j' + k, diff(diff(d)));
  }
}
let peaks = Object.fromEntries(
  Object.entries(all).map(([k, a]) => [
    k,
    a.map(([v, t], i) => [v, t, i + 1]).sort(([x], [y]) => y - x)[0],
  ]),
);
console.log(peaks);
for (let k of ['x', 'y', 'z', 'rot']) console.log(k, all[k]);
for (let k of ['x', 'y', 'z', 'size']) {
  let result = Array.from({ length: 7 }, (_, i) =>
    arr.map((p) => pose(p, i + 1)[k]),
  );
  console.log(
    k,
    [1, 2, 3].map((n) => {
      result = result.map(diff);
      return centroid(result.flat()).toFixed(7);
    }),
  );
}
