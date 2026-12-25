// What the effects look like. Lengths are in shorter sides of the picture, from its lower left corner, so a film of 1080 looks as the page does.
// Only those that are on are written into the shader: `whole` puts it together. First each may move the place that is looked at, then the
// picture is read there, then each may change its colour.
import { DUST, SIZE, SLIPS } from './index.ts';

const HEAD = /* glsl */`#version 300 es
precision highp float;precision highp int;
#define TAU 6.2831853
uniform sampler2D P,N,S;uniform vec2 res,corner;uniform vec4 O[${SIZE}];
`;
/** N: chance. Red and green: grain that is mostly near the middle. Blue: slow hills. Alpha: any value as often as each other. */
const TOOLS = /* glsl */`out vec4 o;flat in vec3 mean;vec2 size;
vec3 see(vec2 q){return texture(P,q/size).rgb;}
vec4 rnd(vec2 p,float cell){return texture(N,p/(cell*256.));}
float light(vec3 c){return dot(c,vec3(.299,.587,.114));}
`;
interface Part { /** Functions. */ more?: string; /** Moves q; `part` is how far red and blue are read beside it. */ move?: string; /** Another way to read the picture. */ read?: string; /** Changes c; p is the place on the screen. */ tone?: string }
const PARTS: Record<string, Part> = {
  tape: {
    move: `float band;{vec4 t=O[5];float row=floor(p.y*240.),e=(p.y-t.y)/.085;band=exp(-e*e)*t.z*t.x;vec4 r=texture(N,vec2(row*.137+O[0].x,row*.0713+O[0].y));
      float foot=smoothstep(.030,.0,p.y)*t.x;q.x+=t.x*(t.w+(r.a-.5)*.0028)+band*(.022+(r.r-.5)*.13)+foot*(.05+.05*(r.a-.5));}`,
    // the light stays where it is, the colour is coarse and comes late
    read: `{float k=O[5].x;vec3 a=(see(q-vec2(.0016*k,0))+see(q+vec2(.0016*k,0)))*.5,s=texture(S,q/size*vec2(.5,1.)).rgb;
      float y=light(a);c=mix(a,y+(s-light(s))*1.22,k);}`,
    tone: `{float k=O[5].x,lines=min(res.x,res.y)/200.;float row=floor(p.y*300.);vec4 r=texture(N,vec2(p.x*.09+O[0].y,row*.0391+O[0].x));c=mix(c,c*.90+vec3(.045,.04,.055),k);
      c*=1.-k*.15*smoothstep(1.7,3.2,lines)*(.5+.5*cos(TAU*p.y*200.));c+=k*(r.r-.5)*.16;vec4 d=rnd(p*vec2(.22,1.)+O[0].yx,1./330.);c=mix(c,vec3(.93),smoothstep(.62,.72,d.r)*min(1.,band*1.5));
      vec4 z=texture(N,vec2(row*.0171+O[0].x,O[0].y+row*.0533));float drop=step(1.-.010*k,z.a)*smoothstep(.05,.0,abs(p.x-z.g*size.x*1.6+.3*size.x)-.09*z.r);c=mix(c,vec3(.95),drop*.8*k);}`,
  },
  glitch: {
    move: `{part.x+=O[2].y;for(int i=0;i<${SLIPS};i++){vec4 a=O[14+i*2],b=O[15+i*2];if(a.w<=0.)break;vec2 d=abs(p-a.xy)-a.zw;if(max(d.x,d.y)>0.)continue;
      if(b.z<.5)q+=b.xy;else if(b.z<1.5){q.x=b.w+(q.x-b.w)*.018;}else{float s=.020;q=(floor(q/s)+.5)*s+b.xy;}part.x=b.z>.5&&b.z<1.5?0.:part.x+O[2].y*1.3;}q.x=mod(q.x,size.x);}`,
    tone: `{float h=O[2].z;if(h>0.){float r=texture(N,vec2(O[2].w,floor(p.y*130.)*.0371+O[2].w)).a;c=mix(c,c*c*1.05,step(1.-.10*h,r));}}`,
  },
  film: {
    more: `float gate(vec2 p,float k,float r){vec2 d=abs(p-size*.5)-size*.5+k+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}`,
    move: `float gap=0.;{float k=O[3].w;q=(q-size*.5)*(1.-.012*k)+size*.5+O[3].xy;float g=.014*k,y=q.y;if(y<0.){gap=smoothstep(-g,-g*.8,y);q.y=y+size.y+g;}else if(y>size.y){gap=smoothstep(size.y+g,size.y+g*.8,y);q.y=y-size.y-g;}if(abs(O[3].y)<.02)gap=0.;}`,
    tone: `{float k=O[3].w,dark=step(.36,light(mean));vec3 mark=mix(vec3(.93,.90,.82),vec3(.07,.055,.045),dark);
      float l=light(c);c=mix(c,mix(c,vec3(l)*vec3(1.06,.98,.84),.42)*vec3(.93,.91,.86)+vec3(.050,.040,.028),k);
      vec4 b=rnd(p,1./110.);c*=O[3].z*(1.-.05*k*(b.b-.5));
      for(int i=0;i<2;i++){vec2 s=i==0?O[4].xy:O[4].zw;if(s.y<=0.)continue;float x=p.x-s.x-.0022*sin(p.y*7.+s.x*40.),w=.0009+.0006*float(i);float a=smoothstep(w+.0010,w-.0002,abs(x))*smoothstep(.40,.62,texture(N,vec2(s.x*3.1+float(i)*.3,p.y*.075+O[0].z*.2)).b);c=mix(c,mark,a*s.y*.8);}
      for(int i=0;i<${DUST};i++){vec4 d=O[8+i];if(d.z==0.)continue;vec2 e=p-d.xy;float c0=cos(d.w),s0=sin(d.w);if(dot(e,e)>d.z*d.z*4.2)continue;e=vec2(e.x*c0-e.y*s0,e.x*s0+e.y*c0);float a;
        if(d.z<0.){float r=-d.z;a=smoothstep(.0021,.0008,abs(length(e+vec2(0,r))-r-.006*sin(e.x*90.)))*step(0.,e.y+r*.9)*step(abs(e.x),r*.9);}
        else{float r=d.z*(.55+1.1*rnd(e+d.xy,1./260.).b);a=smoothstep(r,r*.7,length(e*vec2(1.,1.+.8*sin(d.w*5.))));}c=mix(c,mark,a*(.55+.35*k));}
      c=mix(c,vec3(.035,.028,.022),gap);
      float e=gate(p,.022*k,.075*k)+.0028*k*(rnd(p,1./60.).b-.5);c*=1.-.40*k*smoothstep(-.20,0.,e);c=mix(c,vec3(.022,.018,.015),smoothstep(-.0015,.0025*k+.0001,e)*min(1.,k*8.));}`,
  },
  print: {
    more: `// a screen of dots, as wide as the share of the ink
      float dots(vec2 p,float a,float d){float c=cos(a),s=sin(a),n=104.;p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)*n;vec2 e=fract(p)-.5;vec2 x=abs(e)*2.;x=1.-2.*x*x*(3.-2.*x);float v=.25*(x.x+x.y)+.5,w=clamp(n/min(res.x,res.y)*1.1,.10,.5);return clamp((d*(1.+w)-w*.5-(1.-v))/w+.5,0.,1.);}`,
    read: `{float k=O[6].x,a=O[7].z;vec2 m=q-size*.5,t=vec2(-m.y,m.x)*a;vec3 s=vec3(see(q+part+O[6].zw+t).r,see(q-t*.5).g,see(q-part+O[7].xy-t).b),d=1.-s;
      vec3 raster=vec3(dots(p,.26,d.r),dots(p,1.31,d.g),dots(p,.0,d.b));d=mix(d,raster,.62*k);
      vec4 f=rnd(p+O[7].w,1./420.),b=rnd(p+O[0].zw,1./520.),g=rnd(p+O[0].zw*.7,1./90.);d*=1.-k*(.03+.15*smoothstep(.20,.85,g.b)*smoothstep(.42,.66,b.r)+.7*smoothstep(.75,.82,b.g));
      vec3 paper=mix(vec3(1),vec3(.972,.952,.905)-.055*(f.r-.5)-.05*(rnd(p*vec2(.35,1.)+O[7].w,1./300.).g-.5),k);c=paper*(1.-d*mix(1.,.955,k));}`,
  },
  glow: { tone: `{float k=O[1].z;vec3 m=max(vec3(0),texture(S,q/size*vec2(.5,1.)+vec2(.5,0.)).rgb-.10)*1.11;c=1.-(1.-c)*(1.-m*k*vec3(.92,.72,.62));}` },
  grain: { tone: `{float k=O[1].x,l=light(c);vec4 a=rnd(p+O[0].xy*3.7,1./560.),b=rnd(p.yx+O[0].yx*2.3,1./250.);vec3 g=vec3(a.r)*.8+vec3(a.r,a.g,b.r)*.2-.5;float s=.30*k*(.55+1.8*l*(1.-l));c+=(g+.55*(b.g-.5))*s;}` },
};
/** In this order they lie over each other: how the film was printed, then lit, then shown. */
const ORDER = ['tape', 'glitch', 'film', 'print', 'glow', 'grain'] as const;
export const laid = (on: string[]) => ORDER.filter(id => on.includes(id));
/** Those that need the picture out of focus. */ export const SOFT = ['tape', 'film', 'glow', 'bokeh'];
export const VERT = '#version 300 es\nprecision highp float;uniform sampler2D P;flat out vec3 mean;void main(){mean=textureLod(P,vec2(.5),16.).rgb;vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}';
/** The soft copies, made small first, since nobody sees how sharp they are. They stand beside each other: on the left the late colour of a tape, on the right the picture far out of focus. `HAZE` px on the shorter side. */
export const HAZE = 128, BLUR = ['tape', 'glow'];
export const haze = `${HEAD}uniform vec2 small;uniform bvec2 want;out vec4 o;vec2 size;
vec3 soft(vec2 q,float r){float px=min(res.x,res.y),l=max(0.,log2(r*px)),d=exp2(l)/px*.55;return (textureLod(P,(q+vec2(d,d*.4))/size,l).rgb+textureLod(P,(q+vec2(-d*.4,d))/size,l).rgb+textureLod(P,(q+vec2(-d,-d*.4))/size,l).rgb+textureLod(P,(q+vec2(d*.4,-d))/size,l).rgb)*.25;}
void main(){size=res/min(res.x,res.y);bool right=gl_FragCoord.x>small.x;vec2 q=clamp((gl_FragCoord.xy-vec2(right?small.x:0.,0))/small,0.,1.)*size;vec3 c=vec3(0);
  if(right){if(want.y)c=soft(q,.030)*.45+soft(q,.075)*.35+soft(q,.17)*.20;}else if(want.x){float k=O[5].x,l=max(0.,log2(.010*min(res.x,res.y)))*k;for(int i=0;i<4;i++)c+=textureLod(P,(q-vec2(.004+float(i)*.0075,0)*k)/size,l).rgb*.25;}o=vec4(c,1);}`;
export function whole(on: string[]): string {
  const l = laid(on), of = (k: keyof Part) => l.map(id => PARTS[id][k] ?? '').join('\n'), plain = 'c=part==vec2(0)?see(q):vec3(see(q+part).r,see(q).g,see(q-part).b);', read = l.map(id => PARTS[id].read ?? '').join('') || plain;
  return `${HEAD}${TOOLS}${of('more')}\nvoid main(){size=res/min(res.x,res.y);vec2 p=(gl_FragCoord.xy-corner)/min(res.x,res.y),q=p,part=vec2(0);vec3 c=vec3(0);\n${of('move')}\n${read}\n${of('tone')}\no=vec4(clamp(c,0.,1.),1);}`;
}

/** Bokeh: discs on places of their own that drift. Each has a colour of the picture, and is seen as far as that is another one than the mean of all: over a full screen there is none. */
export const DISCS = 54;
export const DISC = {
  vert: `${HEAD}out vec2 e;flat out vec4 ink;flat out vec3 lean;
float h(float a,float b){return fract(sin(a*127.1+b*311.7+O[30].z*74.7)*43758.5453);}
void main(){
  vec2 size=res/min(res.x,res.y);float i=float(gl_VertexID/6),near=pow(h(i,1.),1.7),r=mix(.030,.135,near)*O[30].y,cols=max(1.,round(sqrt(${DISCS}.*size.x/size.y))),rows=ceil(${DISCS}./cols);vec2 at=(vec2(mod(i,cols),floor(i/cols))+vec2(h(i,2.),h(i,3.))*1.3-.15)/vec2(cols,rows)*size;
  float a=O[30].x*(h(i,4.)<.6?1.:2.)*(h(i,5.)<.5?-1.:1.)+h(i,6.)*TAU;at+=vec2(cos(a),sin(a))*mix(.03,.10,near);
  // its colour: the strongest that it finds, near it and far from it. So on paper too it is a light, and no shadow
  float px=min(res.x,res.y),l=log2(.045*px),sum=0.;vec3 m=textureLod(P,vec2(.5),16.).rgb,c=vec3(0);for(int n=0;n<7;n++){float t=float(n),far=n<3?.06:.55;vec2 g=clamp((at+(vec2(h(i,20.+t),h(i,30.+t))-.5)*2.*far)/size,.02,.98);vec3 s=textureLod(P,g,l).rgb;float hi=max(s.r,max(s.g,s.b)),lo=min(s.r,min(s.g,s.b)),f=((hi-lo)*1.6+hi*.18)*length(s-m);f=f*f*(n<3?1.8:1.)+1e-6;c+=s*f;sum+=f;}c/=sum;
  float paper=smoothstep(.12,.45,dot(m,vec3(.299,.587,.114))),hi=max(c.r,max(c.g,c.b)),up=smoothstep(.02,.16,length(c-m)),breath=.66+.34*sin(a+h(i,7.)*TAU);c*=mix(min(2.6,.95/max(hi,.02)),min(1.25,1./max(hi,.02)),paper);
  float k=O[1].w*O[30].w*up*breath*mix(1.,.50,near);ink=vec4(c*k*mix(.85,.80,paper),k*mix(.45,.80,paper));lean=vec3((at-size*.5)*.28,0);
  int v=gl_VertexID%6;vec2 c2=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.);e=c2*1.04;gl_Position=vec4((at+c2*1.04*r)/size*2.-1.,0,k>.004?1:0);}`,
  frag: `${HEAD}in vec2 e;flat in vec4 ink;flat in vec3 lean;out vec4 o;void main(){float d=max(length(e),length(e+lean.xy)-.06),w=max(fwidth(d),.035);float m=smoothstep(1.,1.-w*1.5,d);m*=.50+.50*smoothstep(.50,.93,d);if(m<=0.)discard;o=ink*m;}`,
};
