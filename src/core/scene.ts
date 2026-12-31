import { mineral } from "./mineral";
import type { Detail } from "./pacing";
import { mix, clamp, leafWave, type Look } from "./motion";
import { gleam, inclusions } from "./gleam";
import * as T from "three";
import { prism, material } from "./prism";
import { pose, ease, cameraPose, weavePose } from "./pose";
import { fibres } from "./fibres";
import { threadProbe } from "./thread-hit";
// A smooth upper bound on the two framing constraints. A hard switch
// between width and height changes the speed of the lens in a single frame.
function framing(a: number, b: number) {
  return (a ** 12 + b ** 12) ** (1 / 12);
}

export function scene(canvas: HTMLCanvasElement, seed = 63) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
  });
  renderer.setClearColor(0x090d0f);
  const world = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 90);
  const { geom: geometry, planes } = prism();
  const shards = Array.from({ length: 8 }, (_, i) => {
    const m = new T.Mesh(geometry, material(i, planes));
    m.renderOrder = 1 + i;
    world.add(m);
    return m;
  });
  const veins = mineral(seed);
  const jewel = shards[0]!.material.uniforms;
  jewel.mineral!.value = veins;
  const frost = inclusions(seed);
  shards[0]!.add(frost);
  const highlights = gleam(shards);
  world.add(highlights.mesh);
  const lines = fibres(
    seed,
    shards.map((m) => m.position),
  );
  world.add(lines.ribbons, lines.motes);
  let probe: ReturnType<typeof threadProbe> | undefined;
  function threadAt(x: number, y: number) {
    probe ??= threadProbe(lines, camera);
    return probe(x, y, width, height, renderer.info.render.frame);
  }
  // Seeded low-frequency studio haze. Bake once, outside the render loop.
  const n = 256,
    noise = new Uint8Array(n * n);
  let state = seed;
  for (let k = 4; k <= 128; k *= 2) {
    const field = Float32Array.from(
      { length: k * k },
      () =>
        (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296,
    );
    for (let j = 0; j < n * n; j++) {
      const u = ((j % n) * k) / n,
        v = (Math.floor(j / n) * k) / n;
      const f = (x: number, y: number) => field[(x % k) + (y % k) * k]!;
      const x = Math.floor(u),
        y = Math.floor(v),
        a = ease(0, 1, u - x),
        b = ease(0, 1, v - y);
      noise[j] =
        noise[j]! +
        (((1 - b) * ((1 - a) * f(x, y) + a * f(x + 1, y)) +
          b * ((1 - a) * f(x, y + 1) + a * f(x + 1, y + 1))) *
          150) /
          Math.sqrt(k);
    }
  }
  // Density and radial falloff are fixed in the plane's own coordinates.
  // Bake both once. The camera still moves through the atmospheric layer.
  const fog = new Uint8Array(n * n * 4);
  for (let j = 0; j < noise.length; j++) {
    const x = ((j % n) + 0.5) / n;
    const y = (Math.floor(j / n) + 0.5) / n;
    const density = (noise[j]! / 255) * (0.64 + 0.63 * ease(0.25, 0.68, y));
    const falloff = 1 - ease(0.05, 0.46, Math.hypot(x - 0.5, y - 0.5));
    const a = 255 * falloff * density ** 2.4 * 0.69;
    fog[4 * j] = 9 + Math.round(0.68 * a);
    fog[4 * j + 1] = 13 + Math.round(0.705 * a);
    fog[4 * j + 2] = 15 + Math.round(0.75 * a);
    fog[4 * j + 3] = 255;
  }
  const tex = new T.DataTexture(fog, n, n);
  tex.minFilter = T.LinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const mist = new T.Mesh(
    new T.PlaneGeometry(12, 9),
    new T.ShaderMaterial({
      uniforms: { fogMap: { value: tex } },
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D fogMap;varying vec2 v;void main(){
 gl_FragColor=texture2D(fogMap,v);}`,
    }),
  );
  mist.position.z = -2;
  world.add(mist);
  const desktop = matchMedia("(min-width:1001px)");
  // Soft transmitted shafts from the moving crown. They remain behind the glass.
  const penumbra = { value: new T.Vector4() };
  const halo = new T.Mesh(
    new T.PlaneGeometry(4, 4),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { penumbra },
      vertexShader: `varying vec2 v; void main(){v=(uv-.5)*.8;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;
 uniform vec4 penumbra;
 void main(){
   float d=length(v);
   vec2 axis=v/max(d,.0001);
   float angle=dot(axis,penumbra.xy);
   float parallel=dot(axis,vec2(-penumbra.y,penumbra.x));
   float rays=.054/(1.+710.*angle*angle)+.063/(1.+100.*parallel*parallel)+
     .03/(1.+1650.*(parallel-.196)*(parallel-.196));
   float fall=1.-smoothstep(.15,.396,d);
   float aura=.135*exp(-d*d*28.)+.20*exp(-d*22.);
   gl_FragColor=vec4(vec3(1.,.513,.194),(aura+rays*penumbra.z)*fall*penumbra.w);
 }`,
    }),
  );
  world.add(halo);

  const restCamera = cameraPose(0.62);
  // Six alternating cuts around a single centre. The last bevel
  // returns to the centre without changing the original Blender track.
  const pearl = [0, 3.13, 2.12, 4.19, 1.03, 5.26, 0.01, -0.16];
  let field = 1,
    aspect = 1,
    width = 0,
    height = 0;
  const handheld = matchMedia("(max-width: 860px) and (orientation:portrait)");
  function aim(cx: number, cy: number) {
    camera.setViewOffset(
      width,
      height,
      (0.5 - cx) * width,
      (0.5 - cy) * height,
      width,
      height,
    );
  }
  function resize(detail: Detail = "high", expanded = false, reading = false) {
    const low = detail === "low";
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    aspect = w / h;
    // In the reader the opaque part of the mask covers the left side
    // (lower two thirds on a phone). Spend those pixels on the visible glass.
    const crop = reading && detail !== "high";
    const left = crop && !handheld.matches ? Math.floor(w * 0.355) : 0;
    const bottom = crop && handheld.matches ? Math.floor(h * 0.65) : 0;
    const area = (w - left) * (h - bottom);
    const density = Math.min(
      devicePixelRatio,
      low
        ? Math.min(1, Math.sqrt((expanded ? 144000 : 157000) / area))
        : detail === "balanced"
          ? Math.min(1.15, Math.sqrt(576000 / area))
          : Math.min(1.6, Math.sqrt(2350000 / (w * h))),
    );
    renderer.setDrawingBufferSize(w, h, density);
    renderer.setScissorTest(crop);
    if (crop) renderer.setScissor(left, bottom, w - left, h - bottom);
    // An off-axis frustum leaves space for fibres to pass behind the
    // editorial column. The inspection view uses a centred camera.
    const lens =
      Number(getComputedStyle(canvas).getPropertyValue("--lens")) || 1;
    field = (w * lens) / h;
    camera.setViewOffset(w * (2 - lens), h, 0, 0, w, h);
    lines.quality(detail, renderer.getPixelRatio(), h);
    shards[0]!.material.uniforms.economy!.value = low;
  }
  resize();
  const tmp = new T.Vector3();
  const rotation = new T.Matrix4();
  const local = new T.Euler(0, 0, 0, "ZYX"),
    turn = new T.Quaternion();
  const axisY = new T.Vector3(0, 1, 0),
    axisX = new T.Vector3(1, 0, 0),
    axisZ = new T.Vector3(0, 0, 1);
  // The WebGL camera has an off-axis frustum in the reader. A ray in
  // eye space follows the pointer through that frustum at every depth.
  const sight = lines.uniforms.sight.value;
  const slip = lines.uniforms.slip.value;
  const lever = new T.Vector3();
  const pivot = new T.Quaternion();
  function frame(
    p: number,
    t: number,
    x = 0,
    focus = -1,
    dt = 0,
    yaw = 0,
    pitch = 0,
    look?: Look,
  ) {
    const { fan, spread, open } = pose(p, 0);
    const tension = ease(0.02, 0.18, p) * (1 - ease(0.19, 0.36, p));
    const { binding, perimeter, curl, transfer, ember, twine } = weavePose(p);
    const cam = cameraPose(p);
    const map = look?.atlas ?? 0,
      page = look?.page ?? 0;
    const compact = handheld.matches;
    const angle = look?.spin ?? 0;
    let dist = framing(
      cam.z - (desktop.matches ? 0 : 1.04) * (1 - open),
      (6.4 + fan * 4 + spread * 3.1) / field,
    );
    if (look) {
      // The optical centre travels as the chapter opens. Keep the same
      // full-window drawing buffer throughout the dolly.
      const offset = (1 - page) * (1 - map);
      const centreX = 0.5 + (compact ? 0 : 0.218) * page;
      const centreY =
        0.5 -
        (compact ? 0.067 : 0.06) * offset -
        (compact ? 0.306 : 0) * page -
        0.026 * map;
      aim(centreX, centreY);
      // In portrait the sculpture sits between the navigation and the
      // numbered shortcuts above the reader, which starts at 30dvh.
      const vertical = compact ? 1 - 0.83 * page : 1;
      const horizontal = compact ? 1 : 1 - 0.485 * page;
      const fit = framing(
        (cam.z - 0.63 * (1 - open)) / vertical,
        (4.48 + 5.25 * fan + 4.4 * spread) / (aspect * horizontal),
      );
      dist = 1 / (mix(1 / fit, 1 / 8.85, map) * look.zoom);
    }
    // Begin the pullback before the leading tip exits the crown.
    const flare = Math.exp(-(((p - 0.279) / 0.062) ** 2));
    camera.position.set(
      mix(cam.x + x * 0.67 * (1 - open), restCamera.x, map),
      mix(cam.y, restCamera.y, map),
      dist + (1 - map) * (flare * (compact ? 2.36 : 1.55) - 0.34 * twine),
    );
    if (yaw || pitch)
      camera.position.applyAxisAngle(axisX, pitch).applyAxisAngle(axisY, yaw);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(mix(cam.roll, restCamera.roll, map));
    const hand = look?.proximity;
    sight.w = hand?.presence.value ?? 0;
    if (hand && sight.w > 0) {
      camera.updateMatrixWorld();
      const P = camera.projectionMatrix.elements;
      const pixels = clamp(height * 0.256, 116, 288);
      const rayX = ((2 * hand.x.value) / width - 1 + P[8]!) / P[0]!;
      const rayY = (1 - (2 * hand.y.value) / height + P[9]!) / P[5]!;
      sight.set(rayX, rayY, (2 * pixels) / (height * P[5]!), sight.w);
      slip.set(
        (hand.x.value - hand.tailX.value) / pixels,
        (hand.tailY.value - hand.y.value) / pixels,
      );
      // Saturate high-speed passes without a hard change of direction.
      slip.multiplyScalar(1 / Math.sqrt(1 + 1.8 * slip.lengthSq()));
    }
    mist.position.copy(camera.position).normalize().multiplyScalar(-2);
    mist.quaternion.copy(camera.quaternion);
    halo.quaternion.copy(camera.quaternion);
    const oblique =
      1 -
      ease(0.06, 0.68, Math.abs(camera.position.z) / camera.position.length());
    const unit = 8.85 * Math.tan(Math.PI / 10);
    const breeze = look?.velocity ?? 0;
    const impulse = look?.impulse ?? 0;
    const wave = 1 - impulse;
    const beatPhase =
      t * 0.94 + 0.36 * Math.sin(t * 0.51) + 0.14 * Math.sin(t * 0.33);
    // A slowly wandering rhythm keeps the shimmer and the drift out of step.
    const driftPhase =
      Math.sin(0.223 * t + 0.76 * Math.sin(0.53 * t)) * Math.cos(0.083 * t);
    const heartPhase =
      t * 1.69 +
      0.38 * Math.sin(t * 0.81) +
      0.17 * Math.sin(t * 0.45) +
      0.29 * driftPhase;
    const activity = look?.activity ?? 0;
    const heart = (0.5 + 0.5 * Math.cos(heartPhase)) ** 3;
    const breathing =
      Math.sin(beatPhase) + 0.42 * Math.sin(beatPhase * 1.73 + 0.3);
    shards.forEach((m, i) => {
      const q = pose(p, i);
      m.position.set(q.x, q.y, q.z);
      // A torsional wave crosses the leaves while the viewer reads. Compose
      // the local oscillation *after* the baked rotation, so that equivalent
      // Euler angles at the end of the spiral yield the same orientation.
      const lag = beatPhase - i * 0.82 + 0.28 * driftPhase * Math.sin(i * 2.39);
      const drift = Math.sin(lag * 0.69 + i * 0.24);
      const recoil = leafWave(impulse, i);
      const pulse = impulse * (1 - Math.cos(10 * wave)) * 0.5;
      if (i) {
        // Two crowns resolve in offset arcs. The maximum sweep happens
        // halfway through the move and vanishes at both anchors.
        const arc = 4 * map * (1 - map);
        const strand = i % 2 ? 1 : -1;
        const a = pearl[i]! + angle + arc * (0.2 + strand * 0.076);
        const cx = Math.cos(a),
          sy = Math.sin(a);
        // Keep the text outside the core. The orbit rolls in the image
        // plane and wobbles in depth so adjacent facets never coincide.
        const rx = Math.min(0.64 * aspect, 1.005);
        const ry = compact ? 0.548 : 0.535;
        const organic = 1 + 0.018 * drift + 0.038 * recoil;
        const dx = cx * rx * unit * organic,
          dy = sy * ry * unit * organic;
        const dz =
          (0.37 * Math.cos(a * 2 + 0.53) + 0.14 * drift) * Math.min(aspect, 1);
        const phase = map + strand * arc * 0.047;
        if (angle && arc) m.position.applyAxisAngle(axisZ, angle * map);
        if (i === 7) m.position.lerp(shards[0]!.position, phase);
        else m.position.lerp(tmp.set(dx, dy, dz), phase);
        m.position.z += arc * (0.17 * strand + 0.12 * cx);
        const gust =
          (0.026 * Math.cos(lag) + 0.018 * Math.sin(0.53 * t + i * 0.39)) *
          q.open;
        m.position.y += gust + map * 0.015 * drift;
        m.position.z += 0.046 * Math.sin(lag * 0.73) * q.open;
        m.position.x += 0.029 * drift * q.open;
        // The outside crown responds first. The inner leaves follow it.
        m.position.addScaledVector(
          m.position,
          0.018 * breathing + 0.025 * recoil,
        );
        m.position.z += breeze * 0.043 * Math.sin(i * 1.31);
      }
      const ripple = (0.5 + 0.5 * Math.cos(lag)) ** 4;
      const hinge = q.fan * (0.176 * ripple - 0.061);
      const weights = lines.uniforms.emphasis.value;
      const weight = weights[i]!;
      const focusWeight = (weights[i] =
        weight +
        (+(i === focus) - weight) * (dt ? 1 - Math.exp(-dt / 105) : 1));
      const idle = 1 - 0.71 * q.fan;
      m.rotation.set(q.rx, q.ry, q.rz, "ZYX");
      local.set(
        0.069 * Math.sin(t * 0.21 + i) * idle +
          (i ? 0 : 0.053 * Math.sin(0.54 * t)) +
          0.097 * Math.sin(lag) * q.spread +
          breeze * 0.044 * drift +
          0.048 * recoil,
        0.145 * Math.sin(t * 0.185 + i * 0.53) * idle +
          (i ? 0 : 0.069 * Math.sin(0.48 * t + 0.32)) +
          hinge +
          0.096 * breeze * (i / 7) +
          0.19 * map * Math.sin(t * 0.28 + i) +
          0.07 * recoil -
          0.14 * focusWeight * q.fan,
        0.041 * Math.cos(i * 0.53 + t * 0.17) +
          0.031 * Math.sin(lag * 0.72) * q.fan +
          0.052 * breathing * idle +
          0.15 * Math.sin(angle) * map,
      );
      m.quaternion.multiply(turn.setFromEuler(local));
      // Tilt in the camera's reference frame. Only the cut and its light
      // turn towards the hand. Both the socket and the hit target stay put.
      let attention = 0;
      if (sight.w > 0) {
        tmp.copy(m.position).applyMatrix4(camera.matrixWorldInverse);
        const size = mix(q.size, i ? 0.275 : 0.492, map);
        const reach = -tmp.z * sight.z * (i ? 0.89 : 1.25) + 0.92 * size;
        const dx = (-tmp.z * sight.x - tmp.x) / reach;
        const dy = (-tmp.z * sight.y - tmp.y) / reach;
        const near = Math.max(0, 1 - dx * dx - dy * dy);
        attention = near * near * sight.w;
        if (attention > 0) {
          lever.set(
            -dy + slip.y * 0.13,
            dx - slip.x * 0.13,
            0.11 * (dx - dy) + 0.12 * (slip.x + slip.y),
          );
          const angle = lever.length() * attention * (i ? 0.78 : 0.51);
          lever.normalize().applyQuaternion(camera.quaternion);
          m.quaternion.premultiply(pivot.setFromAxisAngle(lever, angle));
        }
      }
      m.material.uniforms.orientation!.value.setFromMatrix4(
        rotation.makeRotationFromQuaternion(m.quaternion),
      );
      const scale =
        1 +
        0.022 * breathing +
        (i ? 0.004 : 0.013) * heart +
        0.038 * pulse +
        0.06 * q.spread * Math.cos(lag) +
        0.019 * q.fan * ripple +
        0.045 * focusWeight * q.open;
      const widthScale = clamp(aspect * 0.89, 0.48, 1.02);
      const radius = mix(q.size, (i ? 0.275 : 0.492) * widthScale, map);
      const depth = mix(q.depth, (i ? 0.203 : 0.409) * widthScale, map);
      const rise = 1 + map * focusWeight * 0.113;
      m.scale.set(
        radius * scale * rise,
        radius * scale * rise,
        depth * scale * rise,
      );
      const u = m.material.uniforms;
      u.beat!.value = i === 0 ? 0.85 + 0.21 * Math.sin(1.62 * t) : ripple;
      u.opened!.value = q.open;
      u.selected!.value = focusWeight;
      u.fan!.value = fan;
      u.ember!.value = ember;
      const visible = i === 7 ? 0.67 : i === 3 ? 0.139 : 0.0;
      const charge = ease(0.03, 0.81, q.open);
      // Each blade releases its light as it crosses the shoulder of the
      // seed. Use the actual radius so the stagger survives reverse scroll.
      const free = ease(0.24, 1.04, Math.hypot(q.x, q.y));
      const merging = ease(0.899, 0.929, p) * (1 - free);
      const shell = i === 7 ? visible * (1 - 0.8 * curl) : visible;
      u.power!.value =
        i === 0
          ? 1 +
            0.28 * open +
            0.14 * curl * transfer -
            0.14 * ease(0.915, 0.94, p) * (1 - ease(0.941, 0.965, p))
          : shell * (1 - charge) +
            (0.46 + 0.16 * q.spread) * charge * (1 - 0.97 * merging);
      if (i) u.power!.value *= 1 + map * 0.36;
      if (activity) u.power!.value *= 1 + activity * (i ? 0.52 : 0.24);
      u.power!.value *= 1 - (i ? 0.165 : 0.1) * oblique;
      if (i === 7) u.power!.value *= 1 - ease(0.31, 0.87, map);
      if (attention > 0) u.power!.value *= 1 + attention * (i ? 0.25 : 0.1);
      m.visible = u.power!.value > 0.001;
    });
    const caustic =
      0.89 +
      0.37 * Math.sin(0.47 * t + 0.26 * driftPhase) +
      0.28 * Math.sin(yaw);
    penumbra.value.set(
      Math.cos(caustic),
      Math.sin(caustic),
      0.58 + heart * 0.87,
      0.92 + 0.21 * heart,
    );
    halo.scale.setScalar(1.14 - 0.49 * open + 0.07 * ember);
    const u = lines.uniforms;
    jewel.time!.value = t;
    jewel.heart!.value = heartPhase;
    jewel.wander!.value.set(
      0.049 * Math.sin(0.79 * t + 0.3 * Math.sin(t * 0.49)) +
        0.054 * x +
        breeze * 0.033,
      0.055 * Math.cos(0.92 * t) + 0.023 * Math.sin(heartPhase),
      0.04 * Math.sin(1.28 * t),
    );
    u.heartPhase.value = heartPhase;
    u.spread.value = spread;
    u.clock!.value = t;
    u.tension!.value = tension;
    u.open!.value = open;
    u.web!.value = mix(perimeter, 1, map);
    u.binding.value = binding;
    u.curlAmount.value = curl;
    u.transfer.value = transfer;
    u.twine.value = twine;
    u.ember.value = ember;
    u.mouse!.value = x;
    u.velocity.value = breeze;
    u.impulse.value = impulse;
    u.atlas.value = map;
    u.oblique.value = oblique;
    frost.material.uniforms.time!.value = t;
    frost.material.uniforms.height!.value = canvas.height;
    highlights.update(t, open, canvas.height, sight, camera.matrixWorldInverse);
    renderer.render(world, camera);
  }
  function dispose() {
    geometry.dispose();
    shards.forEach((m) => m.material.dispose());
    tex.dispose();
    veins.dispose();
    lines.silk.dispose();
    for (const m of [
      lines.ribbons,
      lines.motes,
      halo,
      mist,
      highlights.mesh,
      frost,
    ]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    renderer.dispose();
  }
  return { frame, resize, dispose, shards, camera, renderer, threadAt };
}
