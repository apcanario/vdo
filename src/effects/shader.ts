// What the effects look like. Lengths are in shorter sides of the picture, from its lower left corner, so a film of 1080 looks as the page does.
// Only those that are on are written into the shader: `whole` puts it together. First each may move the place that is looked at, then the
// picture is read there, then each may change its colour.
import { DUST, HAND, SIZE, SLIPS } from './index.ts';

const HEAD = /* glsl */`#version 300 es
precision highp float;precision highp int;
#define TAU 6.2831853
uniform sampler2D P,N,S;uniform vec2 res,corner;uniform vec4 O[${SIZE}];
`;
/** N: chance. Red and green: grain that is mostly near the middle. Blue: slow hills. Alpha: any value as often as each other. */
const TOOLS = /* glsl */`out vec4 o;vec2 size;
vec3 see(vec2 q){return texture(P,q/size).rgb;}
vec4 rnd(vec2 p,float cell){return texture(N,p/(cell*256.));}
float light(vec3 c){return dot(c,vec3(.299,.587,.114));}
`;
interface Part { /** Functions. */ more?: string; /** Moves q; `part` is how far red and blue are read beside it. */ move?: string; /** Another way to look at a point of the picture. */ raw?: string; /** Another way to make the colour of a place. */ read?: string; /** Changes c; p is the place on the screen. */ tone?: string }
const PARTS: Record<string, Part> = {
  // Play. O[HAND]: the middle, turned, nearer; past its edge the picture stands as in a mirror  O[HAND+1]: streaks to the middle, the negative
  punch: {
    move: `{vec4 h=O[${HAND}];vec2 d=q-h.xy;float c0=cos(h.z),s0=sin(h.z);q=h.xy+vec2(d.x*c0+d.y*s0,d.y*c0-d.x*s0)/h.w;q=size-abs(mod(q,size*2.)-size);}`,
    tone: `{float k=O[${HAND + 1}].x;if(k>.001){vec2 v=(O[${HAND}].xy-q)*k*.05;vec3 s=c;for(int i=1;i<9;i++)s+=raw(q+v*float(i));c=mix(c,s/9.,min(1.,k*3.));}}`,
  },
  negative: { tone: `c=mix(c,1.-c,O[${HAND + 1}].y);` },
  tape: {
    move: `float band;{vec4 t=O[5];float row=floor(p.y*240.),e=(p.y-t.y)/.085;band=exp(-e*e)*t.z*t.x;vec4 r=texture(N,vec2(row*.137+O[0].x,row*.0713+O[0].y));
      float foot=smoothstep(.030,.0,p.y)*t.x;q.x+=t.x*(t.w+(r.a-.5)*.0028)+band*(.022+(r.r-.5)*.13)+foot*(.05+.05*(r.a-.5));}`,
    // the light stays where it is, the colour is coarse and comes late
    raw: `{float k=O[5].x;vec3 a=(see(q-vec2(.0016*k,0))+see(q+vec2(.0016*k,0)))*.5,s=texture(S,clamp(q/size,0.,1.)*vec2(.5,1.)).rgb;float y=light(a);return mix(a,y+(s-light(s))*1.22,k);}`,
    tone: `{float k=O[5].x,lines=min(res.x,res.y)/200.;float row=floor(p.y*300.);vec4 r=texture(N,vec2(p.x*.09+O[0].y,row*.0391+O[0].x));c=mix(c,c*.90+vec3(.045,.04,.055),k);
      c*=1.-k*.15*smoothstep(1.7,3.2,lines)*(.5+.5*cos(TAU*p.y*200.));c+=k*(r.r-.5)*.16;vec4 d=rnd(p*vec2(.22,1.)+O[0].yx,1./330.);c=mix(c,vec3(.93),smoothstep(.62,.72,d.r)*min(1.,band*1.5));
      vec4 z=texture(N,vec2(row*.0171+O[0].x,O[0].y+row*.0533));float drop=step(1.-.010*k,z.a)*smoothstep(.05,.0,abs(p.x-z.g*size.x*1.6+.3*size.x)-.09*z.r);c=mix(c,vec3(.95),drop*.8*k);}`,
  },
  glitch: {
    move: `{part.x+=O[2].y;for(int i=0;i<${SLIPS};i++){vec4 a=O[15+i*2],b=O[16+i*2];if(a.w<=0.)break;vec2 d=abs(p-a.xy)-a.zw;if(max(d.x,d.y)>0.)continue;
      if(b.z<.5)q+=b.xy;else if(b.z<1.5){q.x=b.w+(q.x-b.w)*.018;}else{float s=.020;q=(floor(q/s)+.5)*s+b.xy;}part.x=b.z>.5&&b.z<1.5?0.:part.x+O[2].y*1.3;}q.x=mod(q.x,size.x);}`,
  },
  film: {
    more: `float gate(vec2 p,float k,float r){vec2 d=abs(p-size*.5)-size*.5+k+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}`,
    move: `float gap=0.;{float k=O[3].w;q=(q-size*.5)*(1.-.012*k)+size*.5+O[3].xy;float g=.014*k,y=q.y;if(y<0.){gap=smoothstep(-g,-g*.8,y);q.y=y+size.y+g;}else if(y>size.y){gap=smoothstep(size.y+g,size.y+g*.8,y);q.y=y-size.y-g;}if(abs(O[3].y)<.02)gap=0.;}`,
    tone: `{float k=O[3].w,l=light(c),b=rnd(p,1./95.).b-.5;c=mix(c,mix(c,vec3(l)*vec3(1.06,.98,.84),.42)*vec3(.93,.91,.86)+vec3(.050,.040,.028),k);c*=O[3].z*(1.-.05*k*b);
      c=mix(c,vec3(.035,.028,.022),gap);
      float e=gate(p,.022*k,.075*k)+.0028*k*b;vec2 v=clamp(p/size,0.,1.);v*=1.-v;c*=1.-.46*k*(1.-smoothstep(0.,.62,pow(16.*v.x*v.y,.42)));c=mix(c,vec3(.022,.018,.015),smoothstep(-.0015,.0025*k+.0001,e)*min(1.,k*8.));}`,
  },
  print: {
    more: `// a screen of dots, as wide as the share of the ink
      float dots(vec2 p,float a,float d){float c=cos(a),s=sin(a),n=104.;p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*n;vec2 e=fract(p)-.5;vec2 x=abs(e)*2.;x=1.-2.*x*x*(3.-2.*x);float v=.25*(x.x+x.y)+.5,w=clamp(n/min(res.x,res.y)*1.1,.10,.5);return clamp((d*(1.+w)-w*.5-(1.-v))/w+.5,0.,1.);}`,
    read: `{float k=O[6].x,a=O[7].z;vec2 m=q-size*.5,t=vec2(-m.y,m.x)*a;vec3 s=vec3(raw(q+part+O[6].zw+t).r,raw(q-t*.5).g,raw(q-part+O[7].xy-t).b),d=1.-s;
      vec3 raster=vec3(dots(p,.26,d.r),dots(p,1.31,d.g),dots(p,.0,d.b));float deep=1.-.85*smoothstep(.55,.95,min(d.r,min(d.g,d.b)));d=mix(d,raster,.55*k);
      vec4 f=rnd(p+O[7].w,1./420.),b=rnd(p+O[0].zw,1./520.),g=rnd(p+O[0].zw*.7,1./90.);d*=1.-k*deep*(.03+.15*smoothstep(.20,.85,g.b)*smoothstep(.42,.66,b.r)+.7*smoothstep(.75,.82,b.g));
      vec3 paper=mix(vec3(1),vec3(.972,.952,.905)-.055*(f.r-.5)-.05*(rnd(p*vec2(.35,1.)+O[7].w,1./300.).g-.5),k);c=paper*(1.-d*mix(1.,.955,k));}`,
  },
  glow: { tone: `{float k=O[1].z;vec3 m=max(vec3(0),texture(S,clamp(q/size,0.,1.)*vec2(.5,1.)+vec2(.5,0.)).rgb);c=1.-(1.-c)*(1.-m*k);}` },
  grain: { tone: `{float k=O[1].x,l=light(c);vec4 a=rnd(p+O[0].xy*3.7,1./560.),b=rnd(p.yx+O[0].yx*2.3,1./250.);vec3 g=vec3(a.r)*.8+vec3(a.r,a.g,b.r)*.2-.5;float s=.30*k*(.55+1.8*l*(1.-l));c+=(g+.55*(b.g-.5))*s;}` },
};
/** In this order they lie over each other: how the picture was sent, printed and lit, then the film that shows it, so its gate stays black. */
const ORDER = ['punch', 'tape', 'glitch', 'print', 'glow', 'film', 'grain', 'negative'] as const;
export const laid = (on: string[]) => ORDER.filter(id => on.includes(id));
/** Those that need the picture out of focus. */ export const SOFT = ['tape', 'glow'];
export const VERT = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}';
/** The soft copies, made small first, since nobody sees how sharp they are. They stand beside each other: on the left the late colour of a tape, on the right the picture far out of focus. `HAZE` px on the shorter side. */
export const HAZE = 96, BLUR = ['tape', 'glow'];
export const haze = `${HEAD}uniform vec2 small;uniform bvec2 want;out vec4 o;vec2 size;
vec3 soft(vec2 q,float r){float px=min(res.x,res.y),l=max(0.,log2(r*px)),d=exp2(l)/px*.55;return (textureLod(P,(q+vec2(d,d*.4))/size,l).rgb+textureLod(P,(q+vec2(-d*.4,d))/size,l).rgb+textureLod(P,(q+vec2(-d,-d*.4))/size,l).rgb+textureLod(P,(q+vec2(d*.4,-d))/size,l).rgb)*.25;}
void main(){size=res/min(res.x,res.y);bool right=gl_FragCoord.x>small.x;vec2 q=clamp((gl_FragCoord.xy-vec2(right?small.x:0.,0))/small,0.,1.)*size;vec3 c=vec3(0);
  if(right){if(want.y){float paper=smoothstep(.15,.5,dot(textureLod(P,vec2(.5),16.).rgb,vec3(.299,.587,.114)));c=mix(soft(q,.030)*.62+soft(q,.075)*.55+soft(q,.17)*.45,soft(q,.018)*.55+soft(q,.045)*.45,paper);
    // on a light picture only a warm rim beside what is light: a wide haze over dark forms is a faded print
    c=max(vec3(0),c-mix(.04,.42,paper))*mix(vec3(1.05,.95,.92),vec3(1.25,.78,.58),paper);}}else if(want.x){float k=O[5].x,l=max(0.,log2(.010*min(res.x,res.y)))*k;for(int i=0;i<4;i++)c+=textureLod(P,(q-vec2(.004+float(i)*.0075,0)*k)/size,l).rgb*.25;}o=vec4(c,1);}`;
export function whole(on: string[]): string {
  const l = laid(on), of = (k: keyof Part) => l.map(id => PARTS[id][k] ?? '').join('\n'), plain = 'c=raw(q);if(part!=vec2(0)){c.r=raw(q+part).r;c.b=raw(q-part).b;}', read = l.map(id => PARTS[id].read ?? '').join('') || plain;
  return `${HEAD}${TOOLS}vec3 raw(vec2 q){${of('raw').trim() || 'return see(q);'}}\n${of('more')}\nvoid main(){size=res/min(res.x,res.y);vec2 p=(gl_FragCoord.xy-corner)/min(res.x,res.y),q=p,part=vec2(0);vec3 c=vec3(0);\n${of('move')}\n${read}\n${of('tone')}\no=vec4(clamp(c,0.,1.),1);}`;
}

/** Bokeh: discs on places of their own that drift. Each has a colour of the picture, and is seen as far as that is another one than the mean of all: over a full screen there is none. */
export const DISCS = 48;
export const DISC = {
  vert: `${HEAD}out vec2 e;flat out vec4 ink;flat out vec3 lean;
float h(float a,float b){return fract(sin(a*127.1+b*311.7+O[14].z*74.7)*43758.5453);}
void main(){
  vec2 size=res/min(res.x,res.y);float i=float(gl_VertexID/6),near=pow(h(i,1.),1.6),r=mix(.020,.170,near)*O[14].y,cols=max(1.,round(sqrt(${DISCS}.*size.x/size.y))),rows=ceil(${DISCS}./cols);vec2 at=(vec2(mod(i,cols),floor(i/cols))+vec2(h(i,2.),h(i,3.))*1.3-.15)/vec2(cols,rows)*size;
  float a=O[14].x*(h(i,4.)<.6?1.:2.)*(h(i,5.)<.5?-1.:1.)+h(i,6.)*TAU;at+=vec2(cos(a),sin(a))*mix(.03,.10,near);
  // its colour: the strongest that it finds, near it and far from it. So on paper too it is a light, and no shadow
  float px=min(res.x,res.y),l=log2(.045*px),sum=0.;vec3 m=textureLod(P,vec2(.5),16.).rgb,c=vec3(0);for(int n=0;n<7;n++){float t=float(n),far=n<2?.10:.60;vec2 g=clamp((at+(vec2(h(i,20.+t),h(i,30.+t))-.5)*2.*far)/size,.02,.98);vec3 s=textureLod(P,g,l).rgb;float hi=max(s.r,max(s.g,s.b)),lo=min(s.r,min(s.g,s.b)),f=((hi-lo)*1.6+hi*.18)*length(s-m);f=f*f*f+1e-7;c+=s*f;sum+=f;}c/=sum;
  // a disc shines more where there is light. At much strength less so: a large one over a star that passes would be a flash
  float paper=smoothstep(.12,.45,dot(m,vec3(.299,.587,.114))),hi=max(c.r,max(c.g,c.b)),here=dot(textureLod(P,at/size,l+.6).rgb,vec3(.299,.587,.114)),up=smoothstep(.02,.16,length(c-m))*mix(mix(.45+1.25*smoothstep(.02,.40,here),.62+.43*smoothstep(.02,.40,here),smoothstep(.5,1.,O[1].w)),1.,paper),breath=.66+.34*sin(a+h(i,7.)*TAU);c*=mix(min(2.6,.95/max(hi,.02)),min(1.25,1./max(hi,.02)),paper);
  float k=O[1].w*O[14].w*up*breath*mix(1.,.42,near);ink=vec4(c*k*mix(.90,.86,paper),k*mix(.45,.66,paper));lean=vec3((at-size*.5)*.28,mix(.16,.75,smoothstep(0.,.8,near)));
  int v=gl_VertexID%6;vec2 c2=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.);e=c2*1.04;gl_Position=vec4((at+c2*1.04*r)/size*2.-1.,0,k>.004?1:0);}`,
  frag: `${HEAD}in vec2 e;flat in vec4 ink;flat in vec3 lean;out vec4 o;
// full in the middle and soft at its edge, the more so the nearer it is; only the far ones have a little of a rim
void main(){float d=max(length(e),length(e+lean.xy)-.06),w=lean.z,m=smoothstep(1.,1.-w,d);m*=1.-(1.-w)*.22*(1.-smoothstep(.35,.90,d));if(m<=0.)discard;o=ink*m;}`,
};
/** What lies on an old film: two scratches and the dust, each a small piece of its own, so the rest of the picture has no work with them. Dark on a light picture, light on a dark one. */
export const MARKS = 2 + DUST;
export const MARK = {
  vert: `${HEAD}out vec2 e;flat out vec4 ink;flat out vec4 d;
void main(){int i=gl_VertexID/6,v=gl_VertexID%6;vec2 size=res/min(res.x,res.y),c=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.),at;float k=O[3].w,a,dark=step(.46,dot(textureLod(P,vec2(.5),16.).rgb,vec3(.299,.587,.114)));
  if(i<2){vec2 s=i==0?O[4].xy:O[4].zw;a=s.y*.8;e=vec2(c.x*.0055,(c.y*.5+.5)*size.y);at=vec2(s.x+e.x,e.y);d=vec4(s.x,float(i),0,0);}
  else{d=O[8+i-2];a=abs(d.z)>0.?.55+.35*k:0.;float r=abs(d.z)*(d.z<0.?1.9:1.7);e=c*r;at=d.xy+e;}
  ink=vec4(mix(vec3(.93,.90,.82),vec3(.07,.055,.045),dark),a);gl_Position=vec4(at/size*2.-1.,0,a>0.?1:0);}`,
  frag: `${HEAD}in vec2 e;flat in vec4 ink;flat in vec4 d;out vec4 o;
void main(){float a;if(d.w==0.&&d.z==0.){float x=e.x-.0022*sin(e.y*7.+d.x*40.),w=.0009+.0006*d.y;a=smoothstep(w+.0010,w-.0002,abs(x))*smoothstep(.40,.62,texture(N,vec2(d.x*3.1+d.y*.3,e.y*.075+O[0].z*.2)).b);}
  else{float c0=cos(d.w),s0=sin(d.w);vec2 q=vec2(e.x*c0-e.y*s0,e.x*s0+e.y*c0);
    if(d.z<0.){float r=-d.z;a=smoothstep(.0021,.0008,abs(length(q+vec2(0,r))-r-.006*sin(q.x*90.)))*step(0.,q.y+r*.9)*step(abs(q.x),r*.9);}
    else{float r=d.z*(.55+1.1*texture(N,(e+d.xy)*260./256.).b);a=smoothstep(r,r*.7,length(q*vec2(1.,1.+.9*abs(sin(d.w*5.)))));}}
  a*=ink.a;o=vec4(ink.rgb*a,a);}`,
};
