import type { Day } from '../data/grid.ts';
import {
  city,
  FOOTPRINT,
  GROW,
  home,
  projectCity,
  top,
  WAVE,
  type Cell,
  type View,
} from './projection.ts';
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

const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aCell;   // x, z, height, delay
layout(location = 3) in vec4 aColor;  // rgb, footprint
uniform mat4 uViewProj;
uniform float uTime;
uniform float uHover;

out vec3 vColor;
out vec3 vNormal;
out vec3 local;
out float vGlow;

float easeOut(float t) { t = clamp(t, 0.0, 1.0); return 1.0 - pow(1.0 - t, 4.0); }

void main() {
  float grow = easeOut((uTime - aCell.w) / ${GROW.toFixed(2)});
  float h = max(0.04, aCell.z * grow);
  // A footprint above 1 marks the ground plate: as wide as asked, seven days deep.
  vec2 foot = aColor.w > 1.0 ? vec2(aColor.w, 7.8) : vec2(aColor.w);
  vec3 p = vec3(aPos.x * foot.x + aCell.x, aPos.y * h, aPos.z * foot.y + aCell.y);
  float id = float(gl_InstanceID);
  vGlow = (id == uHover ? 1.0 : 0.0);
  vColor = aColor.rgb;
  vNormal = aNormal;
  local = aPos;
  gl_Position = uViewProj * vec4(p, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vColor;
in vec3 vNormal;
in vec3 local;
in float vGlow;
out vec4 outColor;
void main() {
  float lid = vNormal.y;
  float side = abs(vNormal.z);
  float lighting = mix(0.56 + 0.32*side, 1.15, lid);
  float ambient = mix(0.50 + local.y * 0.50, 1.0, lid);
  vec3 color = vColor * lighting * ambient;
  vec3 rim = vec3(1.,0.81,0.55);
  color += rim * (1.-lid) * 0.17 * smoothstep(0.84,1.,local.y);
  color += rim * lid * 0.095 * (0.5 - local.z);
  // A thin polished arris catches the light on the illuminated side.
  float edge = mix(local.z, -local.x, side);
  color += rim * (1.-lid) * 0.17 * smoothstep(.44,.5,edge) * local.y;
  color = mix(color, vec3(1.0, 0.96, 0.85), vGlow * (0.45 + local.y * 0.43));
  outColor = vec4(color, 1.0);
}`;
/* ------------------------------------------------------------- geometry -- */

/** Unit box, base on y = 0, footprint [-0.5, 0.5]; position + normal per vertex. */
function box(): Float32Array {
  const faces: [number[], number[][]][] = [
    [
      [0, 1, 0],
      [
        [-1, 1, -1],
        [-1, 1, 1],
        [1, 1, 1],
        [1, 1, -1],
      ],
    ],
    [
      [0, 0, 1],
      [
        [-1, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [-1, 1, 1],
      ],
    ],
    [
      [0, 0, -1],
      [
        [1, 0, -1],
        [-1, 0, -1],
        [-1, 1, -1],
        [1, 1, -1],
      ],
    ],
    [
      [1, 0, 0],
      [
        [1, 0, 1],
        [1, 0, -1],
        [1, 1, -1],
        [1, 1, 1],
      ],
    ],
    [
      [-1, 0, 0],
      [
        [-1, 0, -1],
        [-1, 0, 1],
        [-1, 1, 1],
        [-1, 1, -1],
      ],
    ],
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

function compile(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
  return shader;
}

/* ----------------------------------------------------------------- scene -- */

export interface MapHandle {
  show(days: Day[], selected: number, animate: boolean): void;
  select(index: number): void;
  orbit(yaw: number, pitch: number): void;
  setActive(active: boolean): void;
  resetView(): void;
  resize(): void;
  dispose(): void;
}

export function createMap(
  canvas: HTMLCanvasElement,
  overlay: {
    pin: HTMLElement;
    labels: HTMLElement;
    month: (day: Day) => string;
  },
  view: View,
  onSelect: (index: number, commit: boolean) => void,
): MapHandle | null {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: true,
    premultipliedAlpha: true,
  });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = compile(gl, kind, source);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const uViewProj = gl.getUniformLocation(program, 'uViewProj');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uHover = gl.getUniformLocation(program, 'uHover');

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
  let weeks = 0;
  let selected = 0;
  let projection: ReturnType<typeof projectCity> | undefined;
  let months: { el: HTMLElement; x: number }[] = [];
  let active = false,
    disposed = false,
    raf = 0;
  let shownAt = -Infinity,
    displayed = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () =>
    reduced.matches || document.documentElement.hasAttribute('data-paused');
  const end = WAVE + GROW;
  const { pin, labels } = overlay;
  const events = new AbortController();
  const { signal } = events;
  function paint() {
    if (active && !disposed && !raf) raf = requestAnimationFrame(frame);
  }
  const motion = new MutationObserver(paint);
  motion.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-paused'],
  });
  reduced.addEventListener('change', paint, { signal });
  // A ResizeObserver runs before paint. Fit immediately so the old frame
  // is never stretched across a differently sized canvas for a display cycle.
  let previousWidth = 0,
    previousHeight = 0;
  function resize() {
    if (!active || disposed) return;
    if (
      canvas.clientWidth === previousWidth &&
      canvas.clientHeight === previousHeight
    )
      return;
    cancelAnimationFrame(raf);
    frame(performance.now());
  }
  const dimensions = new ResizeObserver(resize);
  dimensions.observe(canvas);

  function show(days: Day[], index: number, animate: boolean) {
    weeks = days.at(-1)!.week + 1;
    cells = city(days);
    const data = new Float32Array((cells.length + 1) * 8);
    cells.forEach((cell, i) => {
      const level = days[i]!.level;
      const color = LEVELS[level]!;
      data.set(
        [cell.x, cell.z, cell.height, cell.delay, ...color, FOOTPRINT],
        8 * i,
      );
    });
    data.set(
      [0, 0, 0.04, -10, 0.095, 0.089, 0.083, weeks + 0.76],
      8 * cells.length,
    );
    gl!.bindBuffer(gl!.ARRAY_BUFFER, instanceBuffer);
    gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
    labels.replaceChildren();
    months = days
      .filter(
        (d, i) =>
          d.date.endsWith('-01') || (!i && Number(d.date.slice(-2)) < 8),
      )
      .map((day) => {
        const el = document.createElement('span');
        el.textContent = overlay.month(day);
        labels.append(el);
        return { el, x: day.week - (weeks - 1) / 2 };
      });
    selected = index;
    projection = undefined;
    shownAt = animate && !paused() ? performance.now() : -Infinity;
    paint();
  }

  function frame(now: number) {
    raf = 0;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!active || disposed || !cells.length || !w || !h) return;
    previousWidth = w;
    previousHeight = h;
    const dpr = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
    if (canvas.width !== Math.round(w * dpr))
      canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr))
      canvas.height = Math.round(h * dpr);
    if (paused()) shownAt = -Infinity;
    displayed = Math.min(end, Math.max(0, (now - shownAt) / 1000));
    // A tall fullscreen sheet can use its long axis. Keep the manual orbit
    // independent of that camera offset when returning to the inline card.
    const tall = h > w * 1.08;
    const yaw =
      view.yaw +
      (tall ? Math.min(0.88, 0.7 * (h / w - 0.62)) : w > h * 3.1 ? -0.28 : 0);
    const pitch = tall ? Math.min(Math.PI / 2, view.pitch + 0.19) : view.pitch;
    projection = projectCity(cells, weeks, w, h, { ...view, yaw, pitch });
    canvas.dataset.yaw = String(view.yaw);
    canvas.dataset.pitch = String(view.pitch);
    canvas.dataset.zoom = String(view.zoom);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.useProgram(program);
    gl!.bindVertexArray(vao);
    gl!.uniformMatrix4fv(uViewProj, false, projection.matrix);
    gl!.uniform1f(uTime, displayed);
    gl!.uniform1f(uHover, selected);
    gl!.drawArraysInstanced(gl!.TRIANGLES, 0, vertexCount, cells.length + 1);

    // Label the near edge only. As the long side recedes, skip labels
    // instead of stacking several months on top of one another.
    const z = Math.cos(yaw) >= 0 ? 4.18 : -4.18;
    let lastX = -1000,
      lastY = -1000;
    for (const { el, x } of months) {
      const p = projection.screen(x, 0, z);
      const gap = w < 460 ? 31 : 38;
      el.hidden =
        p.x < gap * 0.42 ||
        p.x > w - gap * 0.42 ||
        p.y < 0 ||
        p.y > h - 13 ||
        (Math.abs(p.x - lastX) < gap && Math.abs(p.y - lastY) < 19) ||
        Math.abs(Math.cos(yaw)) < 0.1;
      if (el.hidden) continue;
      lastX = p.x;
      lastY = p.y;
      el.style.transform = `translate(${p.x}px,${p.y}px)`;
    }
    const focus = cells[selected]!;
    const p = projection.screen(focus.x, top(focus, displayed), focus.z);
    pin.hidden =
      p.x < 0 || p.x > w || p.y < 0 || p.y > h || displayed < focus.delay;
    const right = p.x > w - 235;
    const below = p.y < 101;
    const rise = Math.max(37, Math.min(h * 0.29, (below ? h - p.y : p.y) - 62));
    // Keep the text clear of the tallest columns and the edge of the frame.
    pin.toggleAttribute('data-right', right);
    pin.toggleAttribute('data-down', below);
    pin.style.setProperty('--rise', rise + 'px');
    pin.style.setProperty('--leader', Math.hypot(35, rise) + 'px');
    pin.style.setProperty(
      '--tilt',
      Math.atan2(below ? rise : -rise, right ? -35 : 35) + 'rad',
    );
    pin.style.transform = `translate(${p.x}px,${p.y}px)`;
    if (displayed < end) paint();
  }

  type Point = { x: number; y: number };
  const points = new Map<number, Point>();
  let origin: Point | undefined,
    dragged = false;
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const position = (e: PointerEvent | WheelEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.clientWidth) / rect.width,
      y: ((e.clientY - rect.top) * canvas.clientHeight) / rect.height,
    };
  };
  function inspect(p: Point, commit: boolean) {
    if (!projection) return;
    const hit = projection.pick(p.x, p.y, displayed);
    if (hit >= 0) onSelect(hit, commit);
    else if (!commit) onSelect(-1, false);
  }
  // Zoom around the pinch midpoint, not the middle week of the year.
  function zoomAt(from: Point, to: Point, factor: number) {
    const next = Math.min(4, Math.max(1, view.zoom * factor));
    const delta = (limit: number, before: number, after: number) =>
      (before / limit - 0.5) / view.zoom - (after / limit - 0.5) / next;
    const max = 0.5 * (1 - 1 / next);
    view.cx = Math.max(
      -max,
      Math.min(max, view.cx + delta(canvas.clientWidth, from.x, to.x)),
    );
    view.cy = Math.max(
      -max,
      Math.min(max, view.cy + delta(canvas.clientHeight, from.y, to.y)),
    );
    view.zoom = next;
    paint();
  }
  function orbit(yaw: number, pitch: number) {
    view.yaw += yaw;
    view.pitch = Math.min(Math.PI / 2, Math.max(0.09, view.pitch + pitch));
    paint();
  }
  function resetView() {
    Object.assign(view, home());
    paint();
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || points.size >= 2) return;
      const p = position(e);
      if (!points.size) {
        origin = p;
        dragged = false;
      } else dragged = true;
      points.set(e.pointerId, p);
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      onSelect(-1, false);
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      const p = position(e);
      const prev = points.get(e.pointerId);
      if (!prev) {
        if (!points.size && e.pointerType !== 'touch' && !e.buttons)
          inspect(p, false);
        return;
      }
      if (!dragged && origin && distance(p, origin) < 4) return;
      dragged = true;
      points.set(e.pointerId, p);
      if (points.size === 2) {
        const other = Array.from(points.values()).find((q) => q !== p)!;
        const mid = (q: Point) => ({
          x: (other.x + q.x) / 2,
          y: (other.y + q.y) / 2,
        });
        zoomAt(
          mid(prev),
          mid(p),
          distance(other, p) / Math.max(1, distance(other, prev)),
        );
      } else {
        const k = Math.PI / canvas.clientWidth;
        orbit(-(p.x - prev.x) * k, (p.y - prev.y) * k);
      }
    },
    { signal },
  );
  function finish(e: PointerEvent) {
    if (!points.delete(e.pointerId) || points.size) return;
    canvas.style.cursor = '';
    if (
      !dragged &&
      e.type === 'pointerup' &&
      origin &&
      distance(position(e), origin) < 6
    )
      inspect(position(e), true);
    origin = undefined;
  }
  for (const event of [
    'pointerup',
    'pointercancel',
    'lostpointercapture',
  ] as const)
    canvas.addEventListener(event, finish, { signal });
  canvas.addEventListener(
    'pointerleave',
    () => {
      if (!points.size) onSelect(-1, false);
    },
    { signal },
  );
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const p = position(e);
      zoomAt(p, p, Math.exp(-e.deltaY * 0.003));
    },
    { passive: false, signal },
  );
  canvas.addEventListener('dblclick', resetView, { signal });

  return {
    show,
    resetView,
    resize,
    orbit,
    select(index) {
      selected = index;
      paint();
    },
    setActive(value) {
      active = value;
      if (active) paint();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        points.clear();
        canvas.style.cursor = '';
      }
    },
    dispose() {
      disposed = true;
      events.abort();
      motion.disconnect();
      dimensions.disconnect();
      cancelAnimationFrame(raf);
      gl!.deleteVertexArray(vao);
      gl!.deleteBuffer(geomBuffer);
      gl!.deleteBuffer(instanceBuffer);
      gl!.deleteProgram(program);
    },
  };
}
