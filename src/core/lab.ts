import * as T from 'three';
import { cut, glass } from './glass';
export function scene(canvas: HTMLCanvasElement, mode = 3, seed = 63) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 60);
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const geometry = cut();
  const shards = Array.from({ length: 8 }, (_, i) => {
    const m = new T.Mesh(geometry, glass(mode, i));
    world.add(m);
    return m;
  });
  const strands = new T.BufferGeometry();
  const points: number[] = [],
    colors: number[] = [];
  for (let j = 0; j < 110; j++) {
    let a = random() * 6.28,
      z = random() - 0.5,
      k = j % 5;
    random();
    let bright = 0.045 + random() ** 3 * 0.4;
    for (let s = 0; s < 160; s++) {
      for (let i = s; i <= s + 1; i++) {
        let x = i / 10 - 8,
          t = Math.abs(x);
        let y =
          0.22 * x +
          0.52 * Math.sin(x * 1.36 + k * 0.44) +
          (0.25 * Math.sin(a + x * 1.8) + z * 0.74) * Math.min(t, 1) +
          (0.24 * k - 0.48) * t;
        points.push(x, y, z + 0.48 * Math.cos(x + a));
        const v =
          bright * (0.51 + 0.46 * Math.cos(a + 0.9 * x)) * Math.exp(-t * 0.16);
        colors.push(v, v * 0.48, v * 0.25);
      }
    }
  }
  strands.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  strands.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const lines = new T.LineSegments(
    strands,
    new T.LineBasicMaterial({
      transparent: true,
      vertexColors: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  world.add(lines);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  function frame(t = 0, x = 0) {
    camera.position.set(x, 0, 7.9);
    camera.lookAt(0, 0, 0);
    shards.forEach((m, i) => {
      m.rotation.set(
        0.16 * Math.sin(i),
        0.32 + 0.15 * Math.sin(i * 3 + t),
        -0.06 + 0.046 * i,
      );
      m.scale.setScalar(i === 0 ? (mode > 3 ? 0.81 : 0.52) : 0.74 + 0.045 * i);
      m.material.uniforms.power!.value =
        mode > 3
          ? i === 0
            ? 0.87
            : i === 7
              ? 0.64
              : 0.13
          : i === 0
            ? 1
            : 0.22;
    });
    renderer.render(world, camera);
  }
  return { frame, resize };
}
