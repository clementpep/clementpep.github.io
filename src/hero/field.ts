import { fragmentShader, vertexShader } from './shaders.ts';

/**
 * The hero particle field, on raw WebGL2.
 *
 * This was three.js first. It is one draw call of one point cloud with a custom
 * shader — no scene graph, no materials, no loaders, no raycasting — so the
 * library was 513 kB of parse cost buying two matrices and a buffer wrapper.
 * Hand-rolled it is about 3 kB and the site's largest asset disappears.
 */

const COUNT_DESKTOP = 42_000;
const COUNT_MOBILE = 16_000;

/** Nodes per side of the target lattice. */
const GRID = 15;
/** Half-width of the lattice in world units. */
const SPAN = 5.2;

const FOV = (42 * Math.PI) / 180;
const NEAR = 0.1;
const FAR = 100;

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
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 6.4 * Math.cbrt(Math.random());
    chaos[i3] = r * Math.sin(phi) * Math.cos(theta);
    chaos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.75;
    chaos[i3 + 2] = r * Math.cos(phi) * 0.6;

    // --- order: a node, or a point along one of its two forward edges ---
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

/* ------------------------------------------------------------------ webgl -- */

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('shader allocation failed');
  gl.shaderSource(shader, source.trimStart());
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'shader compile failed');
  }
  return shader;
}

function link(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram();
  if (!program) throw new Error('program allocation failed');
  const vs = compile(gl, gl.VERTEX_SHADER, vertexShader);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentShader);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'program link failed');
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

function attribute(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  name: string,
  data: Float32Array,
  size: number,
): WebGLBuffer {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const location = gl.getAttribLocation(program, name);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  return buffer;
}

/** Column-major perspective projection, matching WebGL clip space. */
function perspective(out: Float32Array, aspect: number): void {
  const f = 1 / Math.tan(FOV / 2);
  const range = 1 / (NEAR - FAR);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (FAR + NEAR) * range;
  out[11] = -1;
  out[14] = 2 * FAR * NEAR * range;
}

/**
 * Model-view for a field rotated on Y then X and pushed down -Z. The camera is
 * a plain translation, so the whole thing collapses to one rotation basis plus
 * a single Z offset — no matrix multiply needed at runtime.
 */
function modelView(out: Float32Array, rx: number, ry: number, tz: number): void {
  const ca = Math.cos(ry);
  const sa = Math.sin(ry);
  const cb = Math.cos(rx);
  const sb = Math.sin(rx);

  out[0] = ca;
  out[1] = 0;
  out[2] = -sa;
  out[3] = 0;

  out[4] = sa * sb;
  out[5] = cb;
  out[6] = ca * sb;
  out[7] = 0;

  out[8] = sa * cb;
  out[9] = -sb;
  out[10] = ca * cb;
  out[11] = 0;

  out[12] = 0;
  out[13] = 0;
  out[14] = tz;
  out[15] = 1;
}

export interface FieldHandle {
  setProgress(value: number): void;
  setActive(active: boolean): void;
  dispose(): void;
}

export function createField(canvas: HTMLCanvasElement): FieldHandle | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  const count = isCoarse || window.innerWidth < 720 ? COUNT_MOBILE : COUNT_DESKTOP;

  const program = link(gl);
  gl.useProgram(program);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const { chaos, order, random, scale } = buildBuffers(count);
  const buffers = [
    attribute(gl, program, 'aChaos', chaos, 3),
    attribute(gl, program, 'aOrder', order, 3),
    attribute(gl, program, 'aRandom', random, 1),
    attribute(gl, program, 'aScale', scale, 1),
  ];

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uTime = uniform('uTime');
  const uProgress = uniform('uProgress');
  const uSize = uniform('uSize');
  const uPixelRatio = uniform('uPixelRatio');
  const uModelView = uniform('uModelView');
  const uProjection = uniform('uProjection');

  gl.uniform3f(uniform('uColorChaos'), 0.753, 0.541, 0.243); // #c08a3e
  gl.uniform3f(uniform('uColorOrder'), 0.247, 0.749, 0.584); // #3fbf95

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // additive, so density reads as light
  gl.clearColor(0, 0, 0, 0);

  const projection = new Float32Array(16);
  const view = new Float32Array(16);
  let cameraZ = 11.5;

  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio, isCoarse ? 1.5 : 2);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    // Pull the camera back on narrow viewports so the lattice stays whole.
    cameraZ = w / h < 0.9 ? 15.5 : 11.5;

    perspective(projection, w / h);
    gl.uniformMatrix4fv(uProjection, false, projection);
    gl.uniform1f(uPixelRatio, dpr);
    gl.uniform1f(uSize, w < 720 ? 34 : 46);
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

    // Ease progress toward its target so a flung scroll does not teleport.
    rendered += (progress - rendered) * Math.min(dt * 5.5, 1);

    damped.x += (pointer.x - damped.x) * Math.min(dt * 2.2, 1);
    damped.y += (pointer.y - damped.y) * Math.min(dt * 2.2, 1);

    const ry = damped.x * 0.22 + Math.sin(elapsed * 0.11) * 0.05;
    const rx = -damped.y * 0.16 + Math.cos(elapsed * 0.09) * 0.04;
    // The resolved lattice drifts closer, so structure reads as approach.
    modelView(view, rx, ry, rendered * 1.6 - cameraZ);

    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uProgress, rendered);
    gl.uniformMatrix4fv(uModelView, false, view);

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, count);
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
      buffers.forEach((buffer) => gl.deleteBuffer(buffer));
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}
