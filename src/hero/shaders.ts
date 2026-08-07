export const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uSize;
  uniform float uPixelRatio;

  attribute vec3 aChaos;
  attribute vec3 aOrder;
  attribute float aRandom;
  attribute float aScale;

  varying float vMix;
  varying float vRandom;

  // Cheap trigonometric drift. A real curl-noise field would look marginally
  // better and cost a texture fetch per particle per frame; at 40k points on a
  // laptop integrated GPU this is the honest trade.
  vec3 drift(vec3 p, float t) {
    return vec3(
      sin(p.y * 0.70 + t * 0.55) + 0.5 * sin(p.z * 1.30 - t * 0.31),
      cos(p.z * 0.62 + t * 0.47) + 0.5 * cos(p.x * 1.10 + t * 0.27),
      sin(p.x * 0.81 + t * 0.41) + 0.5 * sin(p.y * 1.20 - t * 0.35)
    );
  }

  void main() {
    // Per-particle stagger, so the field resolves as a sweep rather than a snap.
    float staggered = clamp((uProgress - aRandom * 0.35) / 0.65, 0.0, 1.0);
    float eased = staggered * staggered * (3.0 - 2.0 * staggered);

    vec3 chaos = aChaos + drift(aChaos, uTime) * (0.30 + aRandom * 0.45) * (1.0 - eased);
    vec3 pos = mix(chaos, aOrder, eased);

    vMix = eased;
    vRandom = aRandom;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = uSize * aScale * uPixelRatio * (1.0 / max(-mvPosition.z, 0.001));
  }
`;

export const fragmentShader = /* glsl */ `
  precision mediump float;

  uniform vec3 uColorChaos;
  uniform vec3 uColorOrder;

  varying float vMix;
  varying float vRandom;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;

    float falloff = smoothstep(0.5, 0.05, d);
    vec3 color = mix(uColorChaos, uColorOrder, clamp(vMix * (0.55 + vRandom * 0.55), 0.0, 1.0));

    gl_FragColor = vec4(color, falloff * (0.18 + vRandom * 0.5));
  }
`;
