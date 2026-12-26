import * as T from "three";

type Pt = T.Vector3;
type Plane = T.Vector4;

/** A hexagonal girdle with unequal shoulders and two opposing triangular tables.
 * Each physical face has its own normal. The bevel runs across the girdle. */
export function prism() {
  const attributes: { [k: string]: number[] } = {
    position: [],
    bary: [],
    normal: [],
    edge: [],
  };
  const planes: Plane[] = [];
  function facet(a: Pt, b: Pt, c: Pt, edge = [1, 1, 1]) {
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    // Keep winding consistent with the normal, including at the bevel.
    // The central stone can then cull its back faces before shading.
    const flip = normal.dot(a) < 0;
    if (flip) normal.negate();
    planes.push(new T.Vector4(normal.x, normal.y, normal.z, normal.dot(a)));
    for (const i of flip ? [0, 2, 1] : [0, 1, 2]) {
      attributes.position!.push(...[a, b, c][i]!.toArray());
      attributes.bary!.push(+(i === 0), +(i === 1), +(i === 2));
      attributes.normal!.push(...normal.toArray());
      attributes.edge!.push(...edge);
    }
  }
  const rim = [
    [0.022, 1.14],
    [0.93, 0.55],
    [0.795, -0.57],
    [-0.045, -1.12],
    [-0.91, -0.52],
    [-0.825, 0.54],
  ];
  const border = (side: number) =>
    rim.map(([x, y]) => new T.Vector3(x, y, side * 0.063));
  const front = border(1),
    back = border(-1);
  for (const dir of [1, -1]) {
    const ring = dir === 1 ? front : back;
    const offset = dir > 0 ? 0 : 1;
    const table = [0, 2, 4].map((i) => {
      const v = ring[i + offset]!;
      return new T.Vector3(v.x * 0.72, v.y * 0.72 + 0.022, dir * 0.638);
    });
    facet(table[0]!, table[1]!, table[2]!);
    for (let i = 0; i < 3; i++) {
      const a = table[i]!,
        b = table[(i + 1) % 3]!,
        j = 2 * i + offset;
      const d = ring[j]!,
        e = ring[(j + 1) % 6]!,
        f = ring[(j + 2) % 6]!;
      facet(a, d, e);
      facet(a, e, b);
      facet(b, e, f);
    }
  }
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    facet(front[i]!, back[i]!, back[j]!, [1, 0, 1]);
    facet(front[i]!, front[j]!, back[j]!, [1, 0, 1]);
  }
  const geom = new T.BufferGeometry();
  for (const [name, values] of Object.entries(attributes))
    geom.setAttribute(name, new T.Float32BufferAttribute(values, 3));
  return { geom, planes: planes.slice(0, 20) };
}
const vertexShader = `
 attribute vec3 bary,edge;
 uniform mat3 orientation;
 varying vec3 B,E,L,N,V;
 void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 B=bary;E=edge; L=position;
 // Rotate both vectors into the local orthonormal frame. The inverse
 // transpose retains the actual inclination of a flattened crown.
 mat3 basis=transpose(mat3(viewMatrix)*orientation);
 N=normalize(basis*normalMatrix*normal);
 V=basis*(-v.xyz);
 gl_Position=projectionMatrix*v;
 }`;
const surface = `
varying vec3 B,E,L,N,V;
uniform float power,opened,beat,selected,ember,fan;
uniform mat3 orientation;
const vec3 copper=vec3(1.,.493,.253);
const vec3 honey=vec3(1.,.668,.413);
const vec3 silk=vec3(1.,.874,.728);

float grain(vec2 coord) {
 vec3 p=fract(vec3(coord.xyx)*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float lobe(float t,float width){return 1./(1.+t*t*width);}
float studio(vec3 r){
 float high=dot(r,vec3(-.44,.81,.39));
 float right=dot(r,vec3(.89,.41,-.18));
 float strip=dot(r,vec3(.85,-.37,.37))-.46;
 return .74*smoothstep(.71,.99,high)+.67*smoothstep(.86,1.,right)+
 .86*lobe(strip,340.)*(.6+.4*r.y)+.4*lobe(r.y+.75,145.);
}
float edgeDist(){
 vec3 d=B/max(fwidth(B),vec3(.00001))+1000.*(1.-E);
 return min(d.x,min(d.y,d.z));
}
`;

// Inside the main stone, follow the transmitted ray to the second crown.
// The two nearest supporting planes determine distance and the caustic at the seam.
const interior =
  surface +
  `
uniform vec4 planes[20];
uniform bool economy;
uniform highp sampler3D mineral;
uniform float time,heart;
uniform vec3 wander;

// A floating double point, seen through the entry face. Intersect the ray
// with all eight half-spaces. The long axis precesses inside the outer cut.
vec3 lightSeed(vec3 start,vec3 ray,float phase,float pulse,vec3 background) {
 vec3 axis=normalize(vec3(.24+.27*sin(phase*.31),1.,.33*cos(phase*.48)));
 vec3 u=normalize(cross(axis,vec3(0.,0.,1.)));
 vec3 v=cross(u,axis);
 float a=phase*.67;
 vec3 side=cos(a)*u+sin(a)*v;
 mat3 basis=transpose(mat3(side,axis,cross(side,axis)));
 vec3 p=basis*(start-wander);
 vec3 d=basis*ray;
 float closest=-dot(p,d);
 vec3 foot=p+d*closest;
 float dist2=dot(foot,foot);
 // The surrounding pool has a broad ochre skirt and a white-hot waist.
 vec3 glow=vec3(1.,.40,.095)*(.18/(1.+12.*dist2)+.55/(1.+120.*dist2));
 glow+=vec3(1.,.73,.34)*(.47+.38*pulse)/(1.+500.*dist2);
 glow*=mix(.86+.25*pulse+.26*ember,1.,smoothstep(.043,.0625,dist2));
 if (dist2>.0625) return background+glow;
 float enter=-3.,leave=3.,next=-3.;
 vec3 normal=vec3(0.);
 float size=.075+.01*pulse;
 for(int k=0;k<8;++k){
   vec3 n=vec3((k&1)==0?1.:-1.,(k&2)==0?.407:-.407,(k&4)==0?1.:-1.);
   float den=dot(n,d);
   float h=(size-dot(n,p))/(abs(den)<.00001?.00001:den);
   if(den<0.){
     if(h>enter){ next=enter;enter=h;normal=n; }
     else next=max(next,h);
   } else leave=min(leave,h);
 }
 float coverage=smoothstep(-.012,.012,leave-enter);
 float cut=.5+.5*dot(normalize(normal),normalize(vec3(.36,.9,.29)));
 vec3 spark=mix(vec3(.24,.072,.022),vec3(1.31,1.16,.85),cut*cut);
 spark+=vec3(.91,.88,.84)*lobe(enter-next,4900.) + vec3(.79,.62,.39)*lobe(leave-enter,180.);
 // Reflected light is occluded by the inclusion. Keep the two-facing
 // halves distinct even when a bright shaft crosses behind them.
 vec3 hit=p+enter*d;
 float waist=lobe(hit.y+.002,31000.);
 float tip=smoothstep(.04,.18,abs(hit.y));
 spark+=vec3(.91,.67,.29)*(.71*waist+.46*tip);
 return mix(background+glow,
            spark+glow*.16+background*.037,coverage);
}

void main(){
 vec3 eye=normalize(V);
 float edge=edgeDist();
 vec3 ray=refract(-eye,N,.668);
 float depth=4.,second=4.;
 vec3 exitN=vec3(0.,0.,-1.);
 // Coarse rendering only needs the crown opposite the entry face.
 // The choice is fixed to each triangle and never flips during a drag.
 int offset=economy && N.z>=0. ? 10 : 0;
 int count=economy ? 10 : 20;
 for(int j=0;j<count;++j){
 vec4 wall=planes[j+offset];float den=dot(ray,wall.xyz);
 float d=den>.0001 ? (wall.w-dot(wall.xyz,L))/den : 5.;
 if(d>.002 && d<depth){second=depth;depth=d;exitN=wall.xyz;}
 else if(d>.002)second=min(second,d);
 }
 vec3 exitPoint=L+depth*ray;
 vec3 bounce=reflect(ray,exitN);
 vec3 refl=orientation*reflect(-eye,N);
 vec3 sampleDir=normalize(orientation*(bounce+exitPoint*.34));
 // A narrow moving strip lamp glances off the bezel and its internal image.
 float pendulum=sin(time*.49+.2*sin(time*.81));
 vec3 key=normalize(vec3(.29+.5*pendulum,.77,.53));
 float light=studio(sampleDir);
 float fres=pow(1.-clamp(dot(eye,N),0.,1.),3.);
 vec3 sky=normalize(refl+.11*orientation*L);
 float glint=studio(sky);
 float incidence=clamp(dot(ray,exitN),0.,1.);
 float trapped=1.-smoothstep(.70,.784,incidence);
 float lamp=dot(sampleDir,key)-.46;
 float shine=dot(sky,key)-.39;
 float stripLamp=.26*lobe(lamp,415.)+.56*lobe(lamp-.049,12500.);
 float slash=.16*lobe(shine,127.)+.54*lobe(shine+.028,4500.);
 float seam=abs(second-depth);
 vec3 tr=exp(-depth*vec3(.69,1.52,2.14));
 const vec3 wine=vec3(.285,.043,.039);
 const vec3 pearl=vec3(.88,.923,1.);
 const vec3 flame=vec3(1.,.51,.13);
 vec3 color=vec3(.007,.009,.019)+tr*(.064+.46*light);
 color+=wine*(.064+.087*light)+tr*light*.34;
 color+=silk*(glint*(.076+.28*fres)+fres*.11);
 color+=mix(honey,pearl,.4)*slash*(.14+.62*glint+.2*fres);
 color+=mix(flame,silk,.49)*stripLamp*(.28+trapped);
 color+=(honey*.28+silk*.24*light)*lobe(seam,161.);
 color+=silk*.33*lobe(seam,6400.);
 // The second reflection is focused onto a folded, polished pavilion.
 vec3 p=exitPoint + bounce*(.85+.22*exitPoint.z);
 vec2 z=mat2(.91,.42,-.42,.91)*p.xy;
 float blade=max(abs(z.x),dot(abs(z),vec2(.5,.866)));
 float ridge=blade+.4*p.z-.66;
 float f=clamp(.05+.56*light+.81*trapped,.0,1.2);
 color+=f*(mix(wine,flame,.65)*lobe(ridge,97.)*.51+silk*lobe(ridge-.12,2700.)*.51);
 color+=pearl*lobe(ridge-.14,7300.)*.19*f;
 float pupil=1.-smoothstep(.1,.56,blade);
 color*=1.-.47*pupil;
 // Spectral highlights split at the two edges of the cut.
 float arcLight=dot(normalize(z+.001),vec2(.33,-.94));
 float inner=blade-.46-.24*p.z;
 float platter=(.44+.56*arcLight)*(.58+.33*pendulum)+.55;
 float cut=dot(abs(z-.12*p.z),vec2(.88,.52))-.818;
 color+=vec3(.81,.344,.109)*lobe(cut-.026,11000.)*platter;
 color+=vec3(.35,.39,.61)*lobe(cut,5900.)*platter;
 color+=vec3(.57,.74,.98)*lobe(inner,3320.)*.29*platter;
 color+=vec3(1.,.605,.15)*lobe(inner+.021,4830.)*.35*platter;
 color+=vec3(1.,.84,.49)*smoothstep(.0,.13,inner)*(1.-smoothstep(.16,.18,inner))*.145;
 color+=vec3(.83,.88,1.)*pow(max(0.,dot(normalize(sampleDir),key)),16.)*.38;

 const vec3 champagne=vec3(1.,.844,.63);
 const vec3 topaz=vec3(1.,.418,.121);
 color+=mix(honey,silk,.76)*(.39*exp(-edge*1.6)+.072*exp(-edge*.13))*(.45+.53*glint+.72*light);
 float t=grain(gl_FragCoord.xy)-.5;
 // Warm filigree inside the mineral. Each stratum samples the same solid
 // field at its own refracted depth, so the strands have real parallax.
 float pulse=.5+.5*cos(heart);
 pulse=pulse*pulse*pulse;
 vec3 beam=normalize(mix(-eye,ray,.52));
 vec3 mid=L-beam*dot(L,beam);
 float d2=dot(mid,mid);
 vec3 mist=vec3(0.);
 int layers=economy?1:3;
 for(int i=0;i<layers;i++){
   float z=economy ? 0. : float(i)-1.;
   vec3 p=mid+beam*z*.204;
   float n=texture(mineral,p*.77+vec3(.23,.18,.5)).r;
   float phase=1.38*p.x+1.97*p.y+.71*p.z+1.77*(n-.5);
   float seam=sin(phase*5.7+.61*sin(p.z*7.-time*.56)+z*.59);
   float streak=lobe(seam,72.)+.44*lobe(seam-.22,890.);
   float glow=lobe(phase-.42*sin(time*.61+z*.83),7.);
   mist+=mix(topaz,champagne,n)*(.112*glow+.138*streak)*(.55+.85*glow)*(.6+.58*n);
 }
 color+=mist*(.33+.67*exp(-d2*4.))*(.85+.22*pulse)*(economy ? 2. : 1.);
 // Refraction bends two slender arcs around the axis of the inclusion.
 // The moving waist and its ghost open up as the eye goes round the back.
 vec3 c=mid-wander;
 float spin=.77*time+1.4*c.x+2.6*c.z;
 float bend=dot(c,vec3(.52,.92,.19))-.86*c.x*c.x;
 float winding=.11*sin(spin-c.x*8.);
 float band=bend+.031*cos(spin)+winding;
 float ghost=bend-.126*cos(.68*spin-5.*c.x)+.24*c.x;
 float dew=exp(-6.3*d2);
 color+=dew*(.84+.3*pulse)*(
   mix(flame,pearl,.4)*(.57*lobe(band,25500.)+.13*lobe(band+.017,1030.))+
   silk*(.395*lobe(ghost,17800.)+.14*lobe(ghost-.023,430.)));

 
 color+=champagne*(.122+.185*pulse)*exp(-d2*37.)*(.6+.47*beat);
 color=lightSeed(L,beam,time,pulse,color);
 color+=vec3(.021,.017,.014)*t;
 color*=min(1.18,power);
 // Roll off strong glints without clipping a whole face at white.
 vec3 shoulder=max(color-.71,vec3(0.));
 color=min(color,vec3(.71))+shoulder/(1.+shoulder*2.35);
 gl_FragColor=vec4(color,.958-.12*ember);
}`;

const laminate =
  surface +
  `
void main(){
 vec3 eye=normalize(V);
 float facing=dot(eye,N);
 float e=edgeDist();
 float d=clamp(abs(facing),0.,1.);
 float fres=pow(1.-d,2.4);
 vec3 w=orientation*reflect(-eye,N);
 float panel=studio(normalize(w+orientation*L*.17));
 float upper=dot(N,vec3(.48,.69,.36));
 float grainVal=grain(gl_FragCoord.xy)-.5;
 float rim=exp(-e*1.35)+.14*exp(-e*.12);
 vec2 xy=L.xy;
 // Width in object space. The coordinates follow the six unequal cuts,
 // so the high light can run around the metallic edge of an open blade.
 float side=max(dot(xy,vec2(1.1578,-.1396)),dot(xy,vec2(-1.1517,.0924)));
 float top=max(dot(xy,vec2(.5629,.8663)),dot(xy,vec2(-.6300,.8894)));
 float bottom=max(dot(xy,vec2(.6004,-.9170)),dot(xy,vec2(-.6025,-.8686)));
 float border=max(side,max(top,bottom));
 float width=max(.012,fwidth(border));
 float bevel=smoothstep(.929-width,.995+width,border);
 float lip=lobe(border-.967,1./(.00069+width*width));
 float radius=length(xy*vec2(1.075,.91));
 float wash=lobe(radius-.826,141.);
 float key=.5+.5*cos(atan(xy.y,xy.x)*3.-.98);
 float strip=dot(w,vec3(.50,.75,-.43))+.34*xy.x-.12*xy.y;
 float shine=pow(max(0.,dot(normalize(xy+.001),normalize(vec2(.35+beat,.91)))),4.);
 float reflection=panel*(.46+.47*upper)+.18*lobe(strip-.55,2400.)+.13*lobe(strip-.52,105.);
 float sky=.29+.35*panel+.25*upper+.38*shine;
 
 vec3 color=honey*(.014+.097*fres+.044*wash+.022*panel);
 color+=silk*.168*reflection*(.65+.65*fres);
 color+=silk*rim*(.183+.59*fres)*sky;
 color+=honey*.106*exp(-e*.078)*sky;
 color+=silk*wash*(.185+.48*key)*(.42+panel);
 // A polished shoulder returns a moving band from the warm strip.
 color+=honey*(1.-opened)*lobe(strip-.43,70.)*(.055+.29*wash);
 // Clearer planes during the fan, as the same convex stones turn edge-on.
 color*=1.-fan*.67;
 color+=(silk*.63+honey*.37)*(lip*.68+.24*bevel)*sky*(.78+.46*fan);
 float edgeFire=exp(-e*.82)+.12*exp(-e*.11);
 color+=silk*opened*(.16+.48*beat+selected*.33)*edgeFire*(.5+shine)*(1.-.53*fan);
 color+=silk*(.011+.024*rim)*grainVal;
 color*=.47+.53*smoothstep(-.075,.075,facing);
 color*=mix(.505,1.,opened);
 float bevelLight=lobe(strip-.19-.04*beat,1500.)+.47*lobe(strip-.17,33000.);
 color+=mix(honey,silk,.9)*bevelLight*(.07+.19*wash+.36*lip)*(1.-opened);
 color+=silk*(1.-opened)*(.126*edgeFire+.205*lip)*(.59+.51*panel);
 color+=vec3(1.,.78,.53)*(.63*lip+.33*edgeFire)*lobe(strip-.43,670.)*(1.-opened);
 if(abs(N.z)<.001)color*=.27+.63*smoothstep(0.,.77,e);
 gl_FragColor=vec4(color,power*(1.+selected*.65)*(1.-.26*ember));
}`;
export function material(i: number, planes: Plane[]) {
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader: i === 0 ? interior : laminate,
    uniforms: {
      economy: { value: false },
      time: { value: 0 },
      heart: { value: 0 },
      wander: { value: new T.Vector3() },
      mineral: { value: null },
      power: { value: 1 },
      opened: { value: 0 },
      beat: { value: 1 },
      selected: { value: 0 },
      ember: { value: 0 },
      fan: { value: 0 },
      orientation: { value: new T.Matrix3() },
      planes: { value: planes },
    },
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    side: i === 0 ? T.FrontSide : T.DoubleSide,
    blending: i === 0 ? T.NormalBlending : T.AdditiveBlending,
  });
}
