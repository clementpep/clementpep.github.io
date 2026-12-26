import * as T from 'three';

// Slightly twisted hexagonal girdle with two offset crowns.
export function cut() {
  const ring = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 + 0.12;
    return new T.Vector3(
      Math.sin(a) * 0.96,
      Math.cos(a) * 1.12,
      0.11 * Math.sin(3 * a + 1),
    );
  });
  const vertices: number[] = [],
    edges: number[] = [];
  for (const side of [-1, 1]) {
    const crown = ring.map((v) =>
      v
        .clone()
        .multiplyScalar(0.69)
        .add(new T.Vector3(0.08 * side, 0.09, side * 0.44)),
    );
    const peak = new T.Vector3(-0.11, 0.03, 0.69 * side);
    function face(...vs: T.Vector3[]) {
      for (const v of vs) vertices.push(...v.toArray());
      edges.push(1, 0, 0, 0, 1, 0, 0, 0, 1);
    }
    ring.forEach((v, i) => {
      const j = (i + 1) % 6;
      face(v, ring[j]!, crown[i]!);
      face(crown[i]!, ring[j]!, crown[j]!);
      face(crown[i]!, crown[j]!, peak);
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('bary', new T.Float32BufferAttribute(edges, 3));
  return g;
}

export function glass(mode: number, index: number) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    uniforms: {
      mode: { value: mode },
      power: { value: 1 },
      layer: { value: index },
    },
    vertexShader: `attribute vec3 bary;
varying vec3 P,B,L;
void main(){
 B=bary; L=position;
 vec4 v=modelViewMatrix*vec4(position,1.);
 P=v.xyz; gl_Position=projectionMatrix*v;
}`,
    fragmentShader: `varying vec3 P,B,L;
uniform float mode,power,layer;
void main(){
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));
 vec3 V=normalize(-P);
 vec3 R=reflect(-V,N);
 vec3 T=refract(-V,N,.667);
 float f=pow(1.-abs(dot(N,V)),2.);
 vec3 d=B/max(fwidth(B),vec3(.00001));
 float e=min(d.x,min(d.y,d.z));
 float rim=exp(-e*.95)+.19*exp(-e*.115);
 float windowLight=pow(abs(dot(R,normalize(vec3(-.8,.65,.25)))),14.);
 float strip=exp(-abs(R.y+.32+.22*R.x)*28.);
 float caustic=exp(-abs(length(L.xy+T.xy*.58)-.54)*12.);
 float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.);
 vec3 copper=vec3(1.,.44,.19),light=vec3(1.,.79,.57);
 vec3 c=copper*(.023+.18*f+.09*caustic)+light*(windowLight*.24+.21*strip);
 if(mode==1.) c=light*(.045+.32*f+.36*windowLight)+copper*.02;
 if(mode==2.) c=copper*(.012+.16*caustic+.28*f);
 c+=light*rim*(mode==1.?.05:mode==2.?.72:.38)*(.43+grain+.6*f);
 if(mode>3.){float haze=exp(-e*.058); c=copper*(.021+.27*f+.125*caustic)+light*(windowLight*.37+.24*strip+.136*haze+rim*(.12+.33*f)*(.6+grain)); float thickness=max(.0,1.-length(L.xy))*.8+abs(T.z)*.26;
 c*=exp(-vec3(.74,.67,.53)*thickness);
 float bevel=exp(-abs(length(L.xy*vec2(1.14,.91))-.83)*14.);
 float softbox=pow(max(0.,dot(R,normalize(vec3(.58,.68,.38)))),9.);
 c+=vec3(1.,.86,.75)*(.43*softbox+.21*bevel)*(.34+.66*abs(N.x));
 c+=light*.06*exp(-7.*length(L.xy));}
 c*=.93+.14*grain;
 gl_FragColor=vec4(c,power);
}`,
  });
}
