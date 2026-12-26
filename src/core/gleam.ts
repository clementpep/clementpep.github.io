import * as T from "three";
import { ease } from "./pose";

// Moving highlights belong to the girdle and crown corners. Drawing the falloff
// in the projected neighbourhood of each point avoids a second full-scene pass.
export function gleam(shards: T.Mesh<T.BufferGeometry, T.ShaderMaterial>[]) {
  const spots = [
    [0.022, 1.14, 0.063],
    [0.93, 0.55, 0.063],
    [0.795, -0.57, 0.063],
    [-0.045, -1.12, 0.063],
    [-0.91, -0.52, 0.063],
    [-0.825, 0.54, 0.063],
    [0.016, 0.843, 0.638],
    [0.572, -0.388, 0.638],
    [-0.655, -0.35, 0.638],
  ];
  const lights = shards.length * spots.length;
  const shape = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(lights * 3), 3);
  const state = new T.BufferAttribute(new Float32Array(lights * 2), 2);
  positions.setUsage(T.DynamicDrawUsage);
  state.setUsage(T.DynamicDrawUsage);
  shape.setAttribute("position", positions);
  shape.setAttribute("state", state);
  const m = new T.ShaderMaterial({
    uniforms: { resolution: { value: 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
 uniform float resolution;
 attribute vec2 state;
 varying float energy;
 void main(){
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_PointSize=clamp(resolution*state.x*.74/gl_Position.w,1.,126.);
 energy=state.y;}`,
    fragmentShader: `
 varying float energy;
 void main(){
 vec2 d=gl_PointCoord-.5;
 float r=dot(d,d)*.5476;
 float spill=exp(-19.*r)*.25+exp(-133.*r)*.42+exp(-1300.*r);
 // A tiny aperture star appears only at the peak of a moving glint.
 vec2 q=mat2(.963,.27,-.27,.963)*d;
 vec2 fall=1./(1.+q*q*15500.);
 spill+=smoothstep(.275,.63,energy)*exp(-18.*r)*(.82*fall.x+1.24*fall.y);
 gl_FragColor=vec4(vec3(1.,.693,.441)*spill,energy*(1.-smoothstep(.102,.137,r)));
 }`,
  });
  const mesh = new T.Points(shape, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 11;
  const tmp = new T.Vector3();
  const eye = new T.Vector3();
  function update(
    time: number,
    open: number,
    height: number,
    sight: T.Vector4,
    view: T.Matrix4,
  ) {
    m.uniforms.resolution!.value = height;
    let n = 0;
    for (let i = 0; i < shards.length; i++) {
      const leaf = shards[i]!;
      if (!leaf.visible) continue;
      leaf.updateMatrix();
      const exposure = ease(0, 0.18, leaf.material.uniforms.power!.value);
      for (let j = 0; j < spots.length; j++) {
        const a = spots[j]!;
        tmp.fromArray(a).applyMatrix4(leaf.matrix);
        const glint =
          (0.5 + 0.5 * Math.cos(time * 0.83 + i * 0.67 + j * 2.39)) ** 6;
        const scale = leaf.scale.x;
        const intensity =
          i === 0 ? 0.59 + 0.22 * open : (i === 7 ? 0.46 : 0.08) + open * 0.1;
        // The highlight moves from corner to corner across the actual cut.
        let glancing = 0;
        if (sight.w > 0) {
          eye.copy(tmp).applyMatrix4(view);
          const dx = eye.x + eye.z * sight.x;
          const dy = eye.y + eye.z * sight.y;
          const span = eye.z * sight.z * 0.57;
          const edge = Math.max(0, 1 - (dx * dx + dy * dy) / (span * span));
          glancing = edge * edge * sight.w * (i ? 0.33 : 0.56);
        }
        positions.setXYZ(n, tmp.x, tmp.y, tmp.z);
        state.setXY(
          n,
          scale * 1.38 + 0.3,
          ((0.18 + 0.88 * glint) * intensity + glancing) * exposure,
        );
        n++;
      }
    }
    positions.needsUpdate = state.needsUpdate = true;
    shape.setDrawRange(0, n);
  }
  return { mesh, update };
}

// Inclusions follow the three seams of the inner triangular table. They
// inherit the seed's scale and rotation, even in the middle of the fold.
export function inclusions(seed: number) {
  const values: number[] = [];
  const phases: number[] = [];
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3;
    for (let i = 0; i < 94; i++) {
      const u = random();
      const x = (u - 0.5) * 1.12;
      const y =
        -0.34 + 0.055 * Math.sin(u * 6.28 + a) + (0.5 - random()) * 0.14;
      const z = 0.38 + 0.13 * Math.cos(a + u * 5) + 0.07 * random();
      values.push(
        x * Math.cos(a) - y * Math.sin(a),
        x * Math.sin(a) + y * Math.cos(a),
        z,
      );
      phases.push(k + u, random() ** 3, 0.4 + 0.6 * random());
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(values, 3));
  geo.setAttribute("phase", new T.Float32BufferAttribute(phases, 3));
  const shader = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, height: { value: 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
    attribute vec3 phase;
    uniform float time,height;
    varying float power;
    void main() {
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      float echo=.5+.5*cos(2.0943951*phase.x-time*.74);
      float bright=pow(echo,10.);
      power=(.37+.63*bright)*phase.z*(.33+.67*phase.y);
      float size=height*length(modelViewMatrix[0].xyz)/gl_Position.w;
      gl_PointSize=clamp(size*(.027+.034*phase.y),1.25,8.);
    }`,
    fragmentShader: `
    varying float power;
    void main() {
      vec2 d=gl_PointCoord-.5;
      float r=dot(d,d);
      gl_FragColor=vec4(1.,.876,.664,power*(exp(-48.*r)+.32*exp(-16.*r)));
    }`,
  });
  const mesh = new T.Points(geo, shader);
  mesh.renderOrder = 9;
  return mesh;
}
