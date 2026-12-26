import type { Detail } from "./pacing";
import * as T from "three";
import { paths } from "./tracks.ts";

// Two strands on each leaf run back to the heart. Other strands feed
// the adjacent leaves as the network ties itself together.
const vertex = `
attribute vec4 phase;
attribute vec4 detail;
#ifdef EMBER
uniform sampler2D silk;
#else
attribute vec3 guideSlope;
#endif
uniform vec3 anchor[8];
uniform vec4 sight;
uniform vec2 slip;
uniform float binding,curlAmount,transfer,twine,ember,heartPhase;
uniform float clock,tension,open,web,mouse,spread,pixel,stroke;
uniform float emphasis[8], velocity, impulse, heightPx, atlas, oblique;
varying float energy,dist,signal,bokeh,glide;
#ifndef EMBER
varying float sigma,cover;
#endif

// Evaluate the same vector field on both the gold inclusions and the silk.
// Arc and amp vanish at the sockets. Unbound tails carry the longer swell,
// while the bridges have a standing component and stay fixed at both ends.
vec3 flow(float u,vec3 point,vec3 origin,vec3 delta,vec2 perp,float bind,
          float side,float k,float wave,float depth,float id,float t) {
 float amp=smoothstep(.0,.26,u);
 float arc=sin(u*3.14159265);
 float wave2=sin(6.2831853*u);
 float curl=sin(wave+u*8.-t*.52);
 // The long field is coherent across a bundle, with a second travelling
 // crest delayed by the depth of each guide. Turning the core twists it.
 float phase0=u*6.4-t*3.35+side*.72+depth*.23;
 float breath=sin(phase0)+.32*sin(phase0*1.83+k*.3);
 float wrap=u*8.6+k*2.35-t*1.91+velocity*u*2.45;
 float helix=amp*((.18+.36*u)*depth+.062*sin(2.*wave));
 vec2 torsion=vec2(cos(wrap),sin(wrap));
 float wavefront=1.27*(1.-impulse)-.135;
 float radius=u-wavefront;
 float echo=1./(1.+85.*radius*radius)*impulse*(1.-impulse)*4.;
 // A delayed torsion travels through the section of each bundle.
 // Rotate its Y/Z profile around the diagonal of the original guide,
 // preserving the cross section even in the middle of a large swell.
 float tide=heartPhase-8.8*u-.29*k+.38*side;
 float undertow=5.6*u-.62*t+side*1.73+.27*k;
 float turnAngle=amp*(.48*sin(undertow)+.24*sin(tide*.73+depth*.14)+.13*velocity);
 vec2 pivot=vec2(.258*point.x,-.03);
 vec2 section=point.yz-pivot;
 vec2 roll=vec2(cos(turnAngle),sin(turnAngle));
 vec3 free=point;
 free.yz=pivot+section*roll.x+vec2(-section.y,section.x)*roll.y;
 // The shorter waves run up the long one, like silk lifted by water.
 float train=sin(tide+.42*cos(undertow)+.24*depth);
 float eddy=sin(14.2*u-t*2.83+.53*k+side+depth*.4);
 float strength=amp*(.92+.19*cos(k+u*4.));
 free.y+=strength*(.207*train+.072*eddy);
 free.x+=strength*side*(.138*cos(undertow)+.083*train);
 free.z+=strength*(.28*cos(tide)+.132*eddy);
 free.y+=amp*(sin(10.*u-t*1.73+wave)*.041+.105*sin(u*6.+t*1.42+k*1.83)+mouse*.15*cos(wave));
 free.x+=amp*(sin(7.*u+t*.66+k)*.15+.065*cos(11.*u+wave-t*.5));
 free.z+=.185*amp*cos(8.*u+t*1.15+k);
 free.yz+=torsion*helix;
 float x=(.39+u*4.3)*side;
 vec3 drawn=vec3(x,.26*x+(k-3.)*.085+depth*.12+.149*sin(u*8.+k-t*1.74)+.105*train,depth*.47);
 free=mix(free,drawn,tension*.90);
 vec3 wake=vec3(x, (.28+.032*k)*sin(u*8.6+.31*k-t*1.03)*side
   +depth*(.18+.45*u)+(k-3.)*.124*u, depth*.8+sin(wrap)*.22);
 free=mix(free,wake,ember*smoothstep(.03,.54,u));
 vec3 base=free+origin*(1.-smoothstep(.0,.85,u))-mix(point,drawn,tension*.90)*(open*(1.-smoothstep(0.,.26,u)));
 // The leading edge of each bundle lags behind the hand.
 float swing=amp*(1.-.77*tension);
 base.y+=swing*(.18*breath + .12*echo*side);
 base.z+=swing*(.39*cos(phase0)+.41*side*velocity);
 vec3 bridge=origin+delta*u;
 // The network has sockets at both ends. Bending along the transverse
 // direction leaves every socket on the original moving attachment.
 float stream=sin(tide*.94+id*.72);
 float slack=smoothstep(.04,1.3,length(delta));
 bridge.xy+=perp*arc*slack*(.203*stream+.109*eddy+.056*cos(tide*1.75+wave));
 bridge.z+=arc*slack*(.32*cos(tide+.42*id)+.15*train);
 float turn=.23*cos(id*2.7)+depth*.29+.069*curl;
 bridge.xy+=perp*(arc*turn+.086*wave2*cos(id*.9+t*1.32))*(.48+.92*spread);
 bridge.z+=arc*(depth*.43+.16*cos(u*5.+t));
 float bow=curlAmount*arc*min(1.7,length(delta.xy));
 bridge.xy+=perp*bow*(detail.w>=14.?.17:.395);
 bridge.z+=bow*.17;
 // From the throat of each leaf the still-free strands fold along the
 // diagonal of the fan. They separate into arcs as the network unfolds.
 float stow=open*(1.-spread);
 vec3 folded=origin+vec3(side*u*3.1,u*.48*side,depth*.53*u);
 folded.y+=arc*(.49*depth+.41*cos(id*3.+t*.88))+.138*wave2*sin(k+t*1.91)+.202*arc*train;
 base=mix(base,folded,stow*.79);
 float wind=6.9*u+id*.91+depth*.46-t*1.55+velocity*.63;
 vec2 spin=vec2(sin(wind),cos(wind));
 vec3 coil=mix(origin,vec3(side*(3.25+phase.z*.65),.23*side,depth*.3),u);
 coil.yz+=arc*spin*(.74+.28*depth);
 base=mix(base,coil,twine*.89);
 bridge.yz+=twine*arc*spin*(.38+.09*depth);
 bridge.xy+=perp*arc*(.077*breath+.095*velocity+.11*echo);
 bridge.z+=arc*(.13*spin.y+.2*velocity);
 // Gather the slack into alternating curved paths around the atlas.
 float whorl=.32+.145*sin(5.*u-t*1.93+id*.59);
 float fan=(detail.w>=14. ? -.20 : .15)*length(delta.xy);
 bridge.xy+=perp*atlas*arc*(fan+whorl*depth);
 bridge.z+=atlas*arc*.44*cos(phase0+id);
 // The loose end falls in last. A staggered front travels along the
 // guide, keeping the join exact at both ends of the change of shape.
 // Arc and phase vanish together at the anchors and at rest.
 float coupling=bind*(1.-bind);
 float delay=.26*sin(id*1.78+side*.6)+.14*depth;
 float join=bind+coupling*(.78*(.5-u)+delay);
 vec3 path=mix(base,bridge,join);
 float sweep=arc*coupling;
 float swingPhase=6.28*bind-3.5*u+.46*id+side*.66;
 path.xy+=perp*sweep*(.92*sin(swingPhase)+.37*depth);
 path.z+=sweep*(1.55*cos(swingPhase)+.47*side);
 return path;
}

// A compact force in the eye plane acts on the actual 3D strands. Their
// sockets are clamped at both ends of a bridge. A fast pass leaves more
// twist in the deep strands than in the ones nearest to the hand.
float strokeField(inout vec3 eye, float u, float bind, float depth, float side) {
 float span=max(.001,-eye.z*sight.z);
 vec2 d=(eye.xy+eye.z*sight.xy)/span;
 d+=slip*(.32+.23*depth);
 float fall=max(0.,1.-dot(d,d));
 float free=smoothstep(.0,.16,u)*(1.-bind*smoothstep(.82,1.,u));
 float grip=sight.w*fall*fall*free;
 vec2 tangent=vec2(-d.y,d.x);
 float roll=.19*side+.14*depth;
 eye.xy+=span*grip*(-d*(.52+.12*depth)+tangent*roll+slip*(.27-.09*depth));
 eye.z+=span*grip*(.13+.072*depth);
 return grip;
}

void main(){
 float u=phase.x,id=phase.y,salt=phase.z,weight=phase.w;
 float offset=detail.x;
 float depth=detail.y;
 float plume=detail.w;
 bool link=plume>=14.;
 float side=mod(plume,14.)>=7.?1.:-1.;
 float k=mod(plume,7.);
 float wave=salt*6.28;
 float t=clock*.58;
 vec3 guide=position;
 #ifdef EMBER
   // The particle follows a continuous coordinate along its own ribbon.
   // Use the two neighbouring samples of the same jittered Blender guide.
   float drift=(.049+.051*salt+.019*fract(phase.x*17.))*clock;
   float travel=fract(phase.x+drift+.012*sin(heartPhase+wave));
   u=link?1.-travel:travel;
   float knot=u*float(SEGMENTS);
   ivec2 cell=ivec2(min(int(knot),SEGMENTS-1),int(detail.x));
   guide=mix(texelFetch(silk,cell,0).xyz,texelFetch(silk,cell+ivec2(1,0),0).xyz,knot-float(cell.x));
 #endif
 vec3 origin=anchor[int(id)];
 // Trace the two rings of the network in spatial order, even when
 // the ids follow the left-to-right project index.
 const int peer[8]=int[8](0,2,4,1,6,3,7,5);
 vec3 dest=link?anchor[peer[int(id)]]:vec3(0.);
 // In the six-facet map close the outer loop directly from 6 to 5.
 if(link && id==6. && atlas>0.) dest=mix(dest,anchor[5],smoothstep(.15,.94,atlas));
 vec3 delta=dest-origin;
 // Fade transverse bending into the narrow socket instead of
 // flipping the normal as projected endpoints pass through one another.
 vec2 perp=vec2(-delta.y,delta.x)*inversesqrt(.0676+dot(delta.xy,delta.xy));
 float bind=link?web:binding;
 vec3 center=flow(u,guide,origin,delta,perp,bind,side,k,wave,depth,id,t);
 vec4 eye=modelViewMatrix*vec4(center,1.);
 float contact=0.;
 if(sight.w>0.) contact=strokeField(eye.xyz,u,bind,depth,side);
 float dz=abs(eye.z+length(cameraPosition));
 const int rank[8]=int[8](0,4,3,5,2,6,1,0);
 float phaseShift=float(rank[int(id)])*.072;
 float inbound=(transfer-phaseShift)*1.80;
 float front=1./(1.+130.*(inbound-u)*(inbound-u));
 float sweep=link?0.:curlAmount*front;
 float highlight=emphasis[int(id)];
 float taper=mix(1.-smoothstep(.42,.97,u),.97,bind);
 // At full binding the central socket is at u=1. The light arrives at
 // the leaves before spreading into the perimeter. The crossfade keeps
 // the direction change continuous through the fold.
 float launch = heartPhase-.132*k+.18*side;
 float freeTide = cos(launch-9.6*u);
 float boundTide = cos(launch-(link ? 9.6+6.*u : 9.6*(1.-u)));
 float tide=.5+.5*mix(freeTide,boundTide,bind);
 float bright=.5+.5*cos(wave+u*16.-t*1.9+.43*sin(id+clock*.79));
 float crest=tide*tide*tide;
 energy=weight*(.27+.73*bright)*taper*(1.+highlight*2.35)*mix(.83,.64,bind);
 bokeh=min(1.96,dz*.84)+.54*smoothstep(.33,.9,u);
 // Travel slightly beyond either end before restarting. No hot point
 // jumps from one attachment to the other when the phase wraps.
 float speed=.063+.093*salt;
 float f=1.22*fract(clock*speed+salt*13.+k*.108+tension*.19+web*.24)-.11;
 float trail=1.25*fract(.21*clock-.095*id+wave*.023+web*.25)-.125;
 glide=(u-(link?trail:1.-trail))*45.;
 energy*=(1.+spread*.69+web*.37)*(1.+sweep*3.1);
 energy*=mix(1.,.51,link?curlAmount:0.);
 signal=(u-f)*97.;
 float wavefront=1.27*(1.-impulse)-.135;
 float radius=u-wavefront;
 float echo=1./(1.+85.*radius*radius)*impulse*(1.-impulse)*4.;
 energy*=1.+twine*.47+.19*abs(velocity)+echo*1.32;
 energy*=.93+.49*smoothstep(.05,.4,u);
 energy*=.91+.67*crest+.19*echo;
 // Slightly brighter leading strands trace the pulse in each current.
 energy+=energy*crest*crest*(.91+.17*side)*smoothstep(.35,.91,salt);
 energy*=1.-atlas*(link?.44:.355);
 if (id==7.) energy*=1.-smoothstep(.32,.93,atlas);
 energy*=1.-.56*oblique;
 if(contact>0.) energy*=1.+contact*(1.22+.66*crest+.73*length(slip));
 dist=offset;
 #if defined(EMBER)
   float pulse=.55+.35*sin(t*3.+wave*11.+u*17.);
   float hot=exp(-abs(signal)*.63);
   energy*=(pulse+hot*1.25)*(.68+.31*bright)*mix(1.,.57,spread)
     *smoothstep(.012,.13,u)*(1.-smoothstep(.88,.996,u));
   float blur=smoothstep(.32,1.53,bokeh);
   energy*=(1.-.77*blur)*1.13;
   gl_PointSize=pixel*max(2.6,detail.z*(.84+.51*min(1.7,dz)+hot*.17+1.38*blur));
 #else
   // Project the deformed tangent, including the perspective term. A strip
   // extruded in the model's XY plane disappears when orbited by 90 degrees.
   const float h=.002;
   vec3 ahead=flow(u+h,position+h*guideSlope,origin,delta,perp,bind,side,k,wave,depth,id,t);
   vec3 along=mat3(modelViewMatrix)*(ahead-center);
   if(sight.w>0.){
     vec3 next=(modelViewMatrix*vec4(ahead,1.)).xyz;
     strokeField(next,u+h,bind,depth,side);
     along=next-eye.xyz;
   }
   vec2 projected=along.xy-eye.xy*along.z/eye.z;
   vec2 normal=vec2(-projected.y,projected.x)*inversesqrt(dot(projected,projected)+.00000008);
   float ppw=heightPx*projectionMatrix[1][1]*.5/max(.1,-eye.z);
   float width=(.0057+min(2.,dz*dz)*.0046)*(.86+weight*.67)*stroke*(1.+spread*.29);
   float halfwidth=max(1.43,width*ppw);
   float optical=width*ppw*(.193+.105*min(1.,bokeh));
   float filtered=sqrt(optical*optical+.195);
   cover=optical/filtered;
   sigma=halfwidth/filtered;
   eye.xy+=offset*normal*(halfwidth/ppw);
 #endif
 gl_Position=projectionMatrix*eye;
}`;
const fragment = `
varying float energy,dist,signal,bokeh,glide;
#ifndef EMBER
varying float sigma,cover;
#endif
void main(){
 vec3 honey=vec3(1.,.555,.284);
 vec3 pearl=vec3(1.,.886,.686);
 #if defined(EMBER)
 float r=length(gl_PointCoord-.5)*2.;
 float blur=smoothstep(.32,1.53,bokeh);
 float point=exp(-(12.-6.*blur)*r*r)+.24*exp(-4.*r*r);
 gl_FragColor=vec4(mix(honey,pearl,.66)*energy*point,1.);
 #else
 float d=abs(dist);
 float core=exp(-.5*d*d*sigma*sigma);
 float fine=cover*(core+.055*(1.-smoothstep(0.,1.,d)));
 float light=(exp(-abs(signal)*.96)+.49*exp(-abs(glide)*1.78))
     *cover*(1.-.67*smoothstep(.18,.95,d));
 gl_FragColor=vec4((honey*fine+pearl*light*1.24)*energy/(1.+bokeh*bokeh*.99),1.);
 #endif
}`;
function guide(points: number[][]) {
  const path = new T.CurvePath<T.Vector3>();
  const v = (p: number[], j: number) => new T.Vector3(p[j], p[j + 1], p[j + 2]);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    path.add(new T.CubicBezierCurve3(v(a, 3), v(a, 6), v(b, 0), v(b, 3)));
  }
  return path;
}
export function fibres(seed: number, anchors: T.Vector3[]) {
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const lightRows = 42,
    mediumRows = 84;
  let lightPoints = 0,
    mediumPoints = 0;
  const count = 140,
    steps = 80;
  const data: number[] = [],
    phase: number[] = [],
    detail: number[] = [],
    triangles: number[] = [];
  const slopes: number[] = [];
  const sparks: number[] = [],
    heat: number[] = [],
    dots: number[] = [];
  const curves = paths.map(guide);
  const points = curves.map((c) =>
    Array.from({ length: steps + 1 }, (_, i) => c.getPoint(i / steps)),
  );
  for (let j = 0; j < count; j++) {
    const path = j % 14,
      id =
        path < 7
          ? 1 + [0, 2, 1, 1, 2, 0, 2][path]!
          : 4 + [0, 1, 2, 3, 1, 3, 2][path - 7]!,
      salt = random(),
      depth = random() * 2 - 1;
    const power = 0.1 + 0.62 * random() ** 2;
    const ends = points[path]!;
    const noise = random() * 6.28,
      turn = random() * 0.17 + 0.084;
    const kind = path + 14 * (Math.floor(j / 14) % 2);
    const sparkIds = Array.from(
      { length: 5 },
      () => 1 + Math.floor(random() ** 1.5 * 66),
    );
    const start = data.length / 3;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        P = ends[i]!;
      const ease = 1 - Math.exp(-11 * u);
      const jitter =
        turn *
        ease *
        Math.sin(u * 6 + noise) *
        (0.83 + 0.19 * Math.sin(noise + u * 4));
      const x = P.x + 0.042 * ease * Math.sin(u * 12 + noise) + 0.29 * jitter;
      const y =
        P.y +
        jitter +
        depth * (0.036 + ease * 0.13) +
        0.028 * ease * Math.cos(u * 24 + noise);
      const z = P.z + depth * 0.6 * ease;

      for (const offset of [-1, 1]) {
        data.push(x, y, z);
        phase.push(u, id, salt, power);
        detail.push(offset, depth, 0, kind);
      }
      if (i !== steps) {
        const k = start + i * 2;
        triangles.push(k, k + 1, k + 3, k, k + 3, k + 2);
      }
      if (sparkIds.includes(i)) {
        sparks.push(x, y, z);
        heat.push(u, id, salt, 0.74 + random() * 2.9);
        dots.push(j, depth, 3.8 + random() ** 3 * 6.5, kind);
      }
    }
    // Two seeds may select the same sample. Count emitted points instead
    // of multiplying guide count by five at the quality boundaries.
    if (j + 1 === lightRows) lightPoints = sparks.length / 3;
    if (j + 1 === mediumRows) mediumPoints = sparks.length / 3;
    // A centred difference of the jittered guide, in units per unit of
    // arclength parameter. Both sides of a ribbon use the same tangent.
    for (let i = 0; i <= steps; i++) {
      const lo = Math.max(0, i - 1),
        hi = Math.min(steps, i + 1);
      const a = 3 * start + 6 * lo,
        b = 3 * start + 6 * hi;
      for (let edge = 0; edge < 2; edge++)
        for (let lane = 0; lane < 3; lane++)
          slopes.push(
            ((data[b + lane]! - data[a + lane]!) * steps) / (hi - lo),
          );
    }
  }
  // Texture rows are centre lines before the common procedural deformation.
  const table = new Float32Array(count * (steps + 1) * 4);
  for (let i = 0; i < table.length / 4; i++) {
    for (let lane = 0; lane < 3; lane++)
      table[4 * i + lane] = data[6 * i + lane]!;
  }
  const silk = new T.DataTexture(
    table,
    steps + 1,
    count,
    T.RGBAFormat,
    T.FloatType,
  );
  silk.needsUpdate = true;
  const uniforms = {
    silk: { value: silk },
    sight: { value: new T.Vector4(0, 0, 1, 0) },
    slip: { value: new T.Vector2() },
    heartPhase: { value: 0 },
    atlas: { value: 0 },
    oblique: { value: 0 },
    velocity: { value: 0 },
    impulse: { value: 0 },
    heightPx: { value: 1 },
    anchor: { value: anchors },
    clock: { value: 0 },
    tension: { value: 0 },
    open: { value: 0 },
    web: { value: 0 },
    emphasis: { value: new Float32Array(8) },
    binding: { value: 0 },
    curlAmount: { value: 0 },
    transfer: { value: 0 },
    twine: { value: 0 },
    ember: { value: 0 },
    mouse: { value: 0 },
    spread: { value: 0 },
    pixel: { value: 1 },
    stroke: { value: 1 },
  };
  const obj = (p: number[], a: number[], b: number[], dotted = false) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("phase", new T.Float32BufferAttribute(a, 4));
    g.setAttribute("detail", new T.Float32BufferAttribute(b, 4));
    if (!dotted)
      g.setAttribute("guideSlope", new T.Float32BufferAttribute(slopes, 3));
    const shader = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
      defines: dotted ? { EMBER: 1, SEGMENTS: steps } : {},
      side: T.DoubleSide,
      forceSinglePass: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const m = dotted ? new T.Points(g, shader) : new T.Mesh(g, shader);
    m.frustumCulled = false;
    return m;
  };
  const ribbons = obj(data, phase, detail);
  const reduced: number[] = [];
  for (let j = 0; j < lightRows; j++)
    for (let i = 0; i < 32; i++) {
      const row = j * (steps + 1);
      const base = 2 * (row + Math.round((i * steps) / 32));
      const next = 2 * (row + Math.round(((i + 1) * steps) / 32));
      reduced.push(base, base + 1, next + 1, base, next + 1, next);
    }
  ribbons.geometry.setIndex(triangles.concat(reduced));
  const motes = obj(sparks, heat, dots, true);
  motes.renderOrder = 10;
  function quality(level: Detail, pixel: number, height: number) {
    const low = level === "low";
    const middle = level === "balanced";
    ribbons.geometry.setDrawRange(
      low ? triangles.length : 0,
      low ? reduced.length : middle ? mediumRows * steps * 6 : triangles.length,
    );
    motes.geometry.setDrawRange(
      0,
      low ? Math.min(190, lightPoints) : middle ? mediumPoints : Infinity,
    );
    uniforms.heightPx.value = pixel * height;
    uniforms.pixel.value = Math.max(0.74, pixel);
    uniforms.stroke.value = Math.min(
      4.7,
      Math.max(1.34, 910 / (pixel * height)),
    );
  }
  return { ribbons, motes, uniforms, quality, silk };
}
