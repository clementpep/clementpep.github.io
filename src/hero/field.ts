import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';
import { fragmentShader, vertexShader } from './shaders';

const COUNT_DESKTOP = 42_000;
const COUNT_MOBILE = 16_000;

/** Nodes per side of the target lattice. */
const GRID = 15;
/** Half-width of the lattice in world units. */
const SPAN = 5.2;

interface Buffers {
  chaos: Float32Array;
  order: Float32Array;
  random: Float32Array;
  scale: Float32Array;
}

/**
 * The order state is a node-and-edge network rather than a solid grid: most
 * particles land somewhere along an edge between two adjacent nodes, a minority
 * land on the nodes themselves and are drawn larger. Read at a glance it is a
 * schematic — which is the point, since the chaos state it resolves from is the
 * same particles with no structure at all.
 */
function buildBuffers(count: number): Buffers {
  const chaos = new Float32Array(count * 3);
  const order = new Float32Array(count * 3);
  const random = new Float32Array(count);
  const scale = new Float32Array(count);

  const step = (SPAN * 2) / (GRID - 1);
  const nodeZ = (ix: number, iy: number) => {
    const x = -SPAN + ix * step;
    const y = -SPAN + iy * step;
    return Math.sin(x * 0.42) * Math.cos(y * 0.38) * 0.85;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;

    // --- chaos: uniform inside a sphere, so the cloud has no visible seams ---
    const u = Math.random();
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 6.4 * Math.cbrt(u);
    chaos[i3] = r * Math.sin(phi) * Math.cos(theta);
    chaos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.75;
    chaos[i3 + 2] = r * Math.cos(phi) * 0.6;

    // --- order: node, or a point along one of its two forward edges ---
    const ix = Math.floor(Math.random() * GRID);
    const iy = Math.floor(Math.random() * GRID);
    const onNode = Math.random() < 0.11;

    let ox = -SPAN + ix * step;
    let oy = -SPAN + iy * step;
    let oz = nodeZ(ix, iy);

    if (!onNode) {
      const horizontal = Math.random() < 0.5;
      const jx = horizontal ? Math.min(ix + 1, GRID - 1) : ix;
      const jy = horizontal ? iy : Math.min(iy + 1, GRID - 1);
      const t = Math.random();
      ox += (-SPAN + jx * step - ox) * t;
      oy += (-SPAN + jy * step - oy) * t;
      oz += (nodeZ(jx, jy) - oz) * t;
    }

    order[i3] = ox;
    order[i3 + 1] = oy;
    order[i3 + 2] = oz;

    random[i] = Math.random();
    scale[i] = onNode ? 2.6 + Math.random() * 1.4 : 0.55 + Math.random() * 0.85;
  }

  return { chaos, order, random, scale };
}

export interface FieldHandle {
  setProgress(value: number): void;
  setActive(active: boolean): void;
  dispose(): void;
}

export function createField(canvas: HTMLCanvasElement): FieldHandle {
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  const count = isCoarse || window.innerWidth < 720 ? COUNT_MOBILE : COUNT_DESKTOP;
  const { chaos, order, random, scale } = buildBuffers(count);

  const geometry = new BufferGeometry();
  // `position` is required by three's frustum-culling path even though the
  // vertex shader never reads it; culling is disabled below, and reusing the
  // order buffer avoids allocating a fourth array.
  geometry.setAttribute('position', new BufferAttribute(order, 3));
  geometry.setAttribute('aChaos', new BufferAttribute(chaos, 3));
  geometry.setAttribute('aOrder', new BufferAttribute(order, 3));
  geometry.setAttribute('aRandom', new BufferAttribute(random, 1));
  geometry.setAttribute('aScale', new BufferAttribute(scale, 1));

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uSize: { value: 46 },
      uPixelRatio: { value: 1 },
      uColorChaos: { value: new Color('#c08a3e') },
      uColorOrder: { value: new Color('#7fb8a4') },
    },
  });

  const points = new Points(geometry, material);
  points.frustumCulled = false;

  const group = new Group();
  group.add(points);

  const scene = new Scene();
  scene.add(group);

  const camera = new PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 11.5);

  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);

  let dpr = 1;
  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio, isCoarse ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Pull the camera back on narrow viewports so the lattice stays whole.
    camera.position.z = w / h < 0.9 ? 15.5 : 11.5;
    camera.updateProjectionMatrix();
    material.uniforms.uPixelRatio!.value = dpr;
    material.uniforms.uSize!.value = w < 720 ? 34 : 46;
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Pointer parallax, damped. Tilts the lattice enough to read as a plane in
  // space without ever becoming a thing the visitor has to fight.
  const pointer = { x: 0, y: 0 };
  const damped = { x: 0, y: 0 };
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };
  if (!isCoarse) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }

  let progress = 0;
  let rendered = 0;
  let active = true;
  let visible = !document.hidden;
  let raf = 0;
  let last = performance.now();
  let elapsed = 0;

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    if (!active || !visible) return;

    elapsed += dt;
    material.uniforms.uTime!.value = elapsed;

    // Ease progress toward its target so a flung scroll does not teleport.
    rendered += (progress - rendered) * Math.min(dt * 5.5, 1);
    material.uniforms.uProgress!.value = rendered;

    damped.x += (pointer.x - damped.x) * Math.min(dt * 2.2, 1);
    damped.y += (pointer.y - damped.y) * Math.min(dt * 2.2, 1);
    group.rotation.y = damped.x * 0.22 + Math.sin(elapsed * 0.11) * 0.05;
    group.rotation.x = -damped.y * 0.16 + Math.cos(elapsed * 0.09) * 0.04;
    // The resolved lattice drifts closer, so structure reads as approach.
    group.position.z = rendered * 1.6;

    renderer.render(scene, camera);
  };

  const onVisibility = () => {
    visible = !document.hidden;
    last = performance.now();
  };
  document.addEventListener('visibilitychange', onVisibility);

  raf = requestAnimationFrame(frame);

  return {
    setProgress(value) {
      progress = Math.min(Math.max(value, 0), 1);
    },
    setActive(next) {
      active = next;
      last = performance.now();
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
