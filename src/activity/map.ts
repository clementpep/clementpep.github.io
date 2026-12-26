import { formatDate, formatNumber, monthStarts, type RangeStats } from '../data/activity.ts';

/**
 * The contribution calendar as a 3D city, using raw WebGL2.
 *
 * One instanced draw: a unit box drawn once per day, scaled by that day's
 * count. Heights grow in a diagonal wave whenever a range is shown. Picking is
 * a ray against each box on the CPU — a few hundred slab tests per pointer
 * move is cheaper than a second render pass and keeps the shader trivial.
 */

/** The five luminance levels match the native SVG fallback in core.css. */
const LEVELS: [number, number, number][] = (
  [
    [0x2a, 0x25, 0x21],
    [0x79, 0x42, 0x2f],
    [0xb2, 0x60, 0x3c],
    [0xe3, 0x95, 0x5d],
    [0xf5, 0xd7, 0xb3],
  ] as const
).map(([r, g, b]) => [r / 255, g / 255, b / 255]);

const MAX_HEIGHT = 9;
const FOOTPRINT = 0.8;
const FOV = (32 * Math.PI) / 180;
/** Seconds the wave takes to cross the grid, then one bar's own growth. */
const WAVE = 1.6;
const GROW = 0.9;

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aCell;   // x, z, height, delay
layout(location = 3) in vec4 aColor;  // rgb, footprint
uniform mat4 uViewProj;
uniform float uTime;
uniform float uHover;
uniform float uPulse;
out vec3 vColor;
out vec3 vNormal;
out float vY;
out float vGlow;

float easeOut(float t) { t = clamp(t, 0.0, 1.0); return 1.0 - pow(1.0 - t, 4.0); }

void main() {
  float grow = easeOut((uTime - aCell.w) / ${GROW.toFixed(2)});
  float h = max(0.04, aCell.z * grow);
  // A footprint above 1 marks the ground plate: as wide as asked, seven days deep.
  vec2 foot = aColor.w > 1.0 ? vec2(aColor.w, 7.8) : vec2(aColor.w);
  vec3 p = vec3(aPos.x * foot.x + aCell.x, aPos.y * h, aPos.z * foot.y + aCell.y);
  float id = float(gl_InstanceID);
  vGlow = (id == uHover ? 1.0 : 0.0) + (id == uPulse ? 0.5 + 0.5 * sin(uTime * 4.0) : 0.0) * 0.6;
  vColor = aColor.rgb;
  vNormal = aNormal;
  vY = aPos.y;
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vColor;
in vec3 vNormal;
in float vY;
in float vGlow;
out vec4 outColor;
void main() {
  vec3 light = normalize(vec3(-0.45, 1.0, 0.6));
  float diffuse = max(dot(vNormal, light), 0.0);
  // Sides darken towards the ground: a cheap stand-in for occlusion.
  float occlusion = vNormal.y > 0.5 ? 1.0 : mix(0.55, 1.0, vY);
  vec3 color = vColor * (0.42 + 0.7 * diffuse) * occlusion;
  color = mix(color, vec3(1.0, 0.91, 0.78), clamp(vGlow, 0.0, 1.0) * 0.55);
  outColor = vec4(color, 1.0);
}`;

/* ------------------------------------------------------------- matrices -- */

type Mat4 = Float32Array;

function perspective(fov: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fov / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}

function lookAt(eye: number[], target: number[]): Mat4 {
  const [ex, ey, ez] = eye as [number, number, number];
  let zx = ex - target[0]!;
  let zy = ey - target[1]!;
  let zz = ez - target[2]!;
  let len = Math.hypot(zx, zy, zz);
  zx /= len;
  zy /= len;
  zz /= len;
  // x = up × z with up = (0, 1, 0)
  let xx = zz;
  let xz = -zx;
  len = Math.hypot(xx, xz);
  xx /= len;
  xz /= len;
  const yx = zy * xz;
  const yy = zz * xx - zx * xz;
  const yz = -zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    0, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * ex + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1,
  ]);
}

function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!;
      out[c * 4 + r] = s;
    }
  }
  return out;
}

function invert(m: Mat4): Mat4 | null {
  const inv = new Float32Array(16);
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m as unknown as number[];
  const b00 = a00! * a11! - a01! * a10!;
  const b01 = a00! * a12! - a02! * a10!;
  const b02 = a00! * a13! - a03! * a10!;
  const b03 = a01! * a12! - a02! * a11!;
  const b04 = a01! * a13! - a03! * a11!;
  const b05 = a02! * a13! - a03! * a12!;
  const b06 = a20! * a31! - a21! * a30!;
  const b07 = a20! * a32! - a22! * a30!;
  const b08 = a20! * a33! - a23! * a30!;
  const b09 = a21! * a32! - a22! * a31!;
  const b10 = a21! * a33! - a23! * a31!;
  const b11 = a22! * a33! - a23! * a32!;
  const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return null;
  const d = 1 / det;
  inv[0] = (a11! * b11 - a12! * b10 + a13! * b09) * d;
  inv[1] = (a02! * b10 - a01! * b11 - a03! * b09) * d;
  inv[2] = (a31! * b05 - a32! * b04 + a33! * b03) * d;
  inv[3] = (a22! * b04 - a21! * b05 - a23! * b03) * d;
  inv[4] = (a12! * b08 - a10! * b11 - a13! * b07) * d;
  inv[5] = (a00! * b11 - a02! * b08 + a03! * b07) * d;
  inv[6] = (a32! * b02 - a30! * b05 - a33! * b01) * d;
  inv[7] = (a20! * b05 - a22! * b02 + a23! * b01) * d;
  inv[8] = (a10! * b10 - a11! * b08 + a13! * b06) * d;
  inv[9] = (a01! * b08 - a00! * b10 - a03! * b06) * d;
  inv[10] = (a30! * b04 - a31! * b02 + a33! * b00) * d;
  inv[11] = (a21! * b02 - a20! * b04 - a23! * b00) * d;
  inv[12] = (a11! * b07 - a10! * b09 - a12! * b06) * d;
  inv[13] = (a00! * b09 - a01! * b07 + a02! * b06) * d;
  inv[14] = (a31! * b01 - a30! * b03 - a32! * b00) * d;
  inv[15] = (a20! * b03 - a21! * b01 + a22! * b00) * d;
  return inv;
}

function transform(m: Mat4, x: number, y: number, z: number): [number, number, number, number] {
  return [
    m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
    m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
    m[2]! * x + m[6]! * y + m[10]! * z + m[14]!,
    m[3]! * x + m[7]! * y + m[11]! * z + m[15]!,
  ];
}

/* ------------------------------------------------------------- geometry -- */

/** Unit box, base on y = 0, footprint [-0.5, 0.5]; position + normal per vertex. */
function box(): Float32Array {
  const faces: [number[], number[][]][] = [
    [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
    [[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]],
    [[0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]],
    [[1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]],
    [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]],
  ];
  const out: number[] = [];
  for (const [n, q] of faces) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const v = q[i]!;
      out.push(v[0]! * 0.5, v[1]!, v[2]! * 0.5, n[0]!, n[1]!, n[2]!);
    }
  }
  return new Float32Array(out);
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
  return shader;
}

/* ----------------------------------------------------------------- scene -- */

export interface MapHandle {
  show(range: RangeStats): void;
  setActive(active: boolean): void;
  resetView(): void;
  dispose(): void;
}

interface Cell {
  x: number;
  z: number;
  height: number;
  delay: number;
  date: string;
  count: number;
}

export function createMap(
  canvas: HTMLCanvasElement,
  overlay: { tooltip: HTMLElement; labels: HTMLElement },
  options: { today: string },
): MapHandle | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;

  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const uViewProj = gl.getUniformLocation(program, 'uViewProj');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uHover = gl.getUniformLocation(program, 'uHover');
  const uPulse = gl.getUniformLocation(program, 'uPulse');

  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const geometry = box();
  const vertexCount = geometry.length / 6;
  const geomBuffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, geomBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

  const instanceBuffer = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 0);
  gl.vertexAttribDivisor(2, 1);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, 16);
  gl.vertexAttribDivisor(3, 1);

  gl.enable(gl.DEPTH_TEST);

  let cells: Cell[] = [];
  let instanceCount = 0;
  let pulse = -1;
  let hover = -1;
  let gridWidth = 53;
  let months: { el: HTMLElement; x: number }[] = [];

  // Camera: orbit around the grid centre.
  const DEFAULT_YAW = -0.42;
  const DEFAULT_PITCH = 0.62;
  let yaw = DEFAULT_YAW;
  let pitch = DEFAULT_PITCH;
  let zoom = 1;
  let viewProj: Mat4 = new Float32Array(16);
  let lastInteraction = -Infinity;

  let shownAt = performance.now();
  let raf = 0;
  let active = false;
  let disposed = false;
  const paused = () => document.documentElement.hasAttribute('data-paused');
  const redraw = () => {
    if (active && !disposed) loop();
  };
  const motion = new MutationObserver(redraw);
  motion.observe(document.documentElement, { attributes: true, attributeFilter: ['data-paused'] });
  const dimensions = new ResizeObserver(redraw);
  dimensions.observe(canvas);

  function show(range: RangeStats): void {
    const max = Math.max(1, range.best.count);
    gridWidth = range.weeks;
    const halfW = (range.weeks - 1) / 2;
    cells = range.days.map((d) => {
      const x = d.week - halfW;
      const z = d.weekday - 3;
      const height = d.count === 0 ? 0.06 : 0.25 + MAX_HEIGHT * Math.sqrt(d.count / max);
      const delay = ((d.week + d.weekday) / (range.weeks + 6)) * WAVE;
      return { x, z, height, delay, date: d.date, count: d.count };
    });

    // Ground plate under the grid, drawn as one more (flat, wide) instance.
    const data = new Float32Array((cells.length + 1) * 8);
    cells.forEach((c, i) => {
      const level = range.days[i]!.level;
      const [r, g, b] = LEVELS[level]!;
      data.set([c.x, c.z, c.height, c.delay, r, g, b, FOOTPRINT], i * 8);
    });
    data.set([0, 0, 0.04, -10, 0.075, 0.09, 0.083, range.weeks + 0.8], cells.length * 8);
    instanceCount = cells.length + 1;
    gl!.bindBuffer(gl!.ARRAY_BUFFER, instanceBuffer);
    gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);

    pulse = cells.findIndex((c) => c.date === options.today);
    hover = -1;
    overlay.tooltip.hidden = true;

    overlay.labels.replaceChildren();
    months = monthStarts(range.days).map((m) => {
      const el = document.createElement('span');
      el.textContent = m.label;
      overlay.labels.append(el);
      return { el, x: m.week - halfW };
    });

    shownAt = performance.now() - (paused() ? 10_000 : 0);
    if (active) loop();
  }

  function resize(): boolean {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h) return false;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return true;
  }

  function camera(now: number): void {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    // Fit the grid's length to the canvas width, then let zoom adjust.
    const fit = ((gridWidth / 2 + 2) / (Math.tan(FOV / 2) * aspect)) * 1.12;
    // On a narrow screen, look down the length of the grid instead of across
    // it: perspective then fills the frame rather than shrinking it to a strip.
    const narrow = aspect < 1.3;
    const dist = (narrow ? 52 : Math.max(18, Math.min(140, fit))) / zoom;
    let y = yaw + (narrow ? -0.62 : 0);
    if (!paused() && now - lastInteraction > 3500) {
      y += Math.sin((now - shownAt) / 1000 * 0.18) * 0.28;
    }
    const eye = [
      Math.sin(y) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist,
      Math.cos(y) * Math.cos(pitch) * dist,
    ];
    const target = [0, 1.2, 0];
    viewProj = multiply(perspective(FOV, aspect, 0.5, 400), lookAt(eye, target));
  }

  function project(x: number, y: number, z: number): [number, number] | null {
    const [cx, cy, , cw] = transform(viewProj, x, y, z);
    if (cw <= 0) return null;
    return [((cx / cw + 1) / 2) * canvas.clientWidth, ((1 - cy / cw) / 2) * canvas.clientHeight];
  }

  function frame(now: number): void {
    if (!resize()) return;
    camera(now);
    const t = paused() ? WAVE + GROW : (now - shownAt) / 1000;

    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.useProgram(program);
    gl!.bindVertexArray(vao);
    gl!.uniformMatrix4fv(uViewProj, false, viewProj);
    gl!.uniform1f(uTime, t);
    gl!.uniform1f(uHover, hover);
    gl!.uniform1f(uPulse, pulse);
    gl!.drawArraysInstanced(gl!.TRIANGLES, 0, vertexCount, instanceCount);

    for (const m of months) {
      const p = project(m.x, 0, 4.4);
      if (!p) {
        m.el.style.opacity = '0';
        continue;
      }
      m.el.style.opacity = '';
      m.el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`;
    }
  }

  function loop(): void {
    cancelAnimationFrame(raf);
    const tick = (now: number) => {
      if (!active || disposed) return;
      if (paused()) shownAt = Math.min(shownAt, now - (WAVE + GROW) * 1000);
      frame(now);
      if (!paused()) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------- interaction -- */

  function pick(clientX: number, clientY: number): number {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
    const inv = invert(viewProj);
    if (!inv) return -1;
    const a = transform(inv, nx, ny, -1);
    const b = transform(inv, nx, ny, 1);
    const o = [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
    const e = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
    const d = [e[0]! - o[0]!, e[1]! - o[1]!, e[2]! - o[2]!];
    const t = paused() ? WAVE + GROW : (performance.now() - shownAt) / 1000;
    const half = FOOTPRINT / 2;
    let best = -1;
    let bestT = Infinity;
    cells.forEach((c, i) => {
      const grown = Math.min(1, Math.max(0, (t - c.delay) / GROW));
      const h = Math.max(0.06, c.height * (1 - (1 - grown) ** 4));
      const lo = [c.x - half, 0, c.z - half];
      const hi = [c.x + half, h, c.z + half];
      let tmin = -Infinity;
      let tmax = Infinity;
      for (let k = 0; k < 3; k++) {
        const dk = d[k]!;
        const ok = o[k]!;
        if (Math.abs(dk) < 1e-9) {
          if (ok < lo[k]! || ok > hi[k]!) return;
          continue;
        }
        let t1 = (lo[k]! - ok) / dk;
        let t2 = (hi[k]! - ok) / dk;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return;
      }
      if (tmin > 0 && tmin < bestT) {
        bestT = tmin;
        best = i;
      }
    });
    return best;
  }

  function showTooltip(index: number, clientX: number, clientY: number): void {
    hover = index;
    if (paused()) redraw();
    const tip = overlay.tooltip;
    if (index < 0) {
      tip.hidden = true;
      canvas.style.cursor = 'grab';
      return;
    }
    const c = cells[index]!;
    tip.innerHTML = `<strong>${formatNumber(c.count)}</strong> ${c.count === 1 ? 'contribution' : 'contributions'}<span>${formatDate(c.date, true)}</span>`;
    tip.hidden = false;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    tip.style.transform = `translate(${Math.min(x + 14, rect.width - tip.offsetWidth - 8)}px, ${Math.max(8, y - tip.offsetHeight - 14)}px)`;
    canvas.style.cursor = 'pointer';
  }

  let dragging: { x: number; y: number; yaw: number; pitch: number; id: number } | null = null;

  const onDown = (event: PointerEvent) => {
    dragging = { x: event.clientX, y: event.clientY, yaw, pitch, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
    lastInteraction = performance.now();
  };

  const onMove = (event: PointerEvent) => {
    if (dragging && dragging.id === event.pointerId) {
      const width = canvas.clientWidth || 1;
      yaw = dragging.yaw - ((event.clientX - dragging.x) / width) * Math.PI;
      pitch = Math.min(1.35, Math.max(0.12, dragging.pitch + ((event.clientY - dragging.y) / width) * Math.PI));
      lastInteraction = performance.now();
      showTooltip(-1, 0, 0);
      return;
    }
    if (event.pointerType === 'mouse') showTooltip(pick(event.clientX, event.clientY), event.clientX, event.clientY);
  };

  const onUp = (event: PointerEvent) => {
    if (!dragging) return;
    const moved = Math.hypot(event.clientX - dragging.x, event.clientY - dragging.y);
    dragging = null;
    canvas.style.cursor = 'grab';
    // A tap without a drag inspects the bar under the finger.
    if (moved < 6) showTooltip(pick(event.clientX, event.clientY), event.clientX, event.clientY);
  };

  const onLeave = () => {
    if (!dragging) showTooltip(-1, 0, 0);
  };

  // Zoom only on a deliberate gesture: pinch on a trackpad, or Ctrl + wheel.
  // A plain wheel keeps scrolling the page.
  const onWheel = (event: WheelEvent) => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    if (paused()) redraw();
    zoom = Math.min(2.6, Math.max(0.7, zoom * Math.exp(-event.deltaY * 0.0025)));
    lastInteraction = performance.now();
  };

  const onDouble = () => resetView();

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('dblclick', onDouble);

  function resetView(): void {
    yaw = DEFAULT_YAW;
    pitch = DEFAULT_PITCH;
    zoom = 1;
    lastInteraction = -Infinity;
    if (paused()) redraw();
  }

  return {
    show,
    resetView,
    setActive(value) {
      active = value;
      if (active) loop();
      else cancelAnimationFrame(raf);
    },
    dispose() {
      disposed = true;
      dimensions.disconnect();
      motion.disconnect();
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDouble);
      gl!.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
