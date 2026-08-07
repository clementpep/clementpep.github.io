export const vertexShader = /* glsl */ `#version 300 es
  precision highp float;

  uniform float uTime;
  uniform float uProgress;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform mat4 uModelView;
  uniform mat4 uProjection;

  in vec3 aChaos;
  in vec3 aOrder;
  in float aRandom;
  in float aScale;

  out float vMix;
  out float vRandom;

  // Cheap trigonometric drift. A real curl-noise field would look marginally
  // better and cost a texture fetch per particle per frame; at 42k points on a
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

    vec4 viewPosition = uModelView * vec4(pos, 1.0);
    gl_Position = uProjection * viewPosition;
    gl_PointSize = uSize * aScale * uPixelRatio * (1.0 / max(-viewPosition.z, 0.001));
  }
`;

export const fragmentShader = /* glsl */ `#version 300 es
  precision mediump float;

  uniform vec3 uColorChaos;
  uniform vec3 uColorOrder;

  in float vMix;
  in float vRandom;

  out vec4 fragColor;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;

    float falloff = smoothstep(0.5, 0.05, d);
    vec3 color = mix(uColorChaos, uColorOrder, clamp(vMix * (0.55 + vRandom * 0.55), 0.0, 1.0));

    fragColor = vec4(color, falloff * (0.18 + vRandom * 0.5));
  }
`;
