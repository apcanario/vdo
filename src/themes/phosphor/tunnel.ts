// The tunnel: a flight along a way that bends in space, through a tube of storm clouds. The tube stands in space and the eye moves, so a bend that is
// seen far ahead comes and is flown through, and what is near passes many times faster than what is far. Its wall is two skins of cloud (light.ts,
// `skin`): an outer one that closes the tube, and torn shreds inside it that hide what is behind them.
/** Nets of the skins. */ export const RINGS = 26, SIDES = 22;
/** The way. The way is ROAD long and begins again, and all that hangs on the place along it has its period there: so the end of a loop is its beginning. */
export const WAY = /* glsl */`
const float ROAD=26.,DEEP=20.;
// where the eye is on the way. It goes faster and slower over the minutes
float gone(){return LOOP*ROAD+fract(LIFE*1.25/ROAD)*ROAD+9.*W(53.,L[3].x);}
// how wild the ride is: calm stretches, and storms
float wild(){return clamp(.42+.38*ARC+.30*W(67.,L[3].y),.12,1.);}
vec2 road(float s){float a=s/ROAD*TAU;return (vec2(sin(a+L[3].x*TAU),cos(a+L[3].y*TAU))*2.1+vec2(sin(a*3.+2.),cos(a*2.+L[3].z*TAU))*.30)*(.40+.50*wild());}
// how far the eye leans: it banks into the bends and turns slowly over
float bank(){float s=gone();return clamp((road(s+3.).x-road(s).x)*.55,-1.1,1.1)+.45*sin(LOOP*TAU*2.+L[3].w*TAU)+fract(LIFE/47.)*TAU*(L[3].x>.5?1.:-1.);}
// the middle of the tube so far ahead of the eye, which looks along the way but comes a little late
vec2 tube(float z){float s=gone();vec2 o=road(s);return road(s+z)-o-(road(s+4.)-o)/4.*z*.74;}
float girth(float s){float a=s/ROAD*TAU;return .50*LARGE*(1.+.16*sin(a*2.+1.)+.10*sin(a*6.)+.20*W(41.,.1)*(.4+.6*ARC)+.14*BASS);}
// 1: the far end is open and stars stand in it
float mouth(){return smoothstep(.35,.90,W(73.,L[3].z*.5+.15));}
// can the eye see a point of the tube, or is a bend before it
float seen(vec2 p,float z){vec2 q=p/z;float on=1.;for(int k=1;k<5;k++){float y=z*float(k)*.19;on*=smoothstep(1.02,.80,length(q*y-tube(y))/girth(gone()+y));}return on;}
float reach(){return mix(DEEP,3.6,mouth());}
`;
/** What does not change in the wall: clouds drawn out along the way. Once round the tube, and once along the whole road. Light on the billows, large fields, where fire is, thickness. */
export const MADE = { wide: 1024, high: 2048, how: /* glsl */`
float T(vec2 p){return textureLod(N,p,0.).r;}
vec4 made(vec2 w){
  float b=w.x,s=w.y,big=T(vec2(b*2.,s*4.)),bend=(big-.5)*.20,run=T(vec2(b*6.+bend,s*7.));vec2 at=vec2(b*3.+bend,s*16.+bend*1.6);float n=T(at),up=T(at+vec2(.012,.06)),fine_=T(at*3.+bend);
  float body=n*.60+run*.28+fine_*.34+(big-.5)*.55,edge=clamp(.55+(n-up)*2.6,.12,1.5),thick=smoothstep(.30,.98,body);thick*=.55+.45*thick;
  // order: long bands of cloud that go the whole way and wind with it. An eye can follow one from the end until it has passed
  float band=T(vec2(b*4.+bend*.8,s*1.))*.62+T(vec2(b*9.+bend,s*2.))*.38;band=smoothstep(.30,.66,band);thick=mix(thick*.45,thick*1.15+.16,band);
  // ribs of light and shade across the way, bent by the clouds: by them the eye sees that the wall is round
  float rib=.5+.5*sin(6.2831853*(s*13.+(big-.5)*1.1+(n-.5)*.5));thick*=.55+.80*rib;
  return vec4(thick*edge/1.5,big,T(vec2(b+.4,s*2.)),clamp(n*.55+run*.40+fine_*.18,0.,1.));}` };
/** What is the same for a whole picture is worked out at the corners, and not at each point. */
const PASS = /* glsl */`flat {way} vec4 all0;flat {way} vec4 all1;flat {way} vec4 all2;flat {way} vec3 fire_;flat {way} vec3 cold_;flat {way} vec3 mid_;{way} vec4 deep_;{way} vec4 end_;{way} float hole_;`;
export const PLACE = PASS.replaceAll('{way}', 'out') + /* glsl */`
vec4 skin(vec2 at,int layer,out vec3 p){
  float z=.10*pow(DEEP/.10,1.-at.y),in_=float(layer);float s=gone()+z,a=at.x*TAU;
  // the clouds stand out into the tube, each at its own place of the way
  float bulge=textureLod(N,vec2(at.x*2.+in_*.37,s/ROAD*6.),0.).r-.5,still_=smoothstep(5.,1.2,z),r=girth(s)*(layer==0?1.+.30*bulge*still_:.70+.45*bulge*still_);
  vec2 q=tube(z)+vec2(cos(a),sin(a))*r;p=vec3(turn(q,bank()),z);
  // small lightning in the clouds: one place at a time, for a moment
  float slots=8.,k=LOOP*slots,i=floor(k),f=k-i,lucky=textureLod(N,vec2(i*.137+L[3].w,.31),0.).r,where=fract(textureLod(N,vec2(.71,i*.219+L[3].y),0.).r*7.),here=gone()-(LOOP-i/slots)*ROAD+4.5+3.*lucky,blow=smoothstep(0.,.14,f)*pow(1.-f,6.)*smoothstep(.40,.58,lucky+.22*wild()+.3*HIGH);
  all0=vec4(wild(),mouth(),reach(),blow);all1=vec4(where,here,.14*wild()+.10*W(37.,.2),1.+.20*BASS);all2=vec4(L[3].x>.5?1.:-1.,L[1].w*exp(-L[2].x*2.2),L[2].x*7.,(1.-L[0].z)*(1.-L[0].z)*L[4].z);
  // of the two colours of the film the warmer one is the fire; violet stands between the cold one and it. What the person chose is drawn to fire and ice: without the two this is no such place
  bool first=L[5].r-L[5].b>L[6].r-L[6].b;vec3 hot=first?L[5].rgb:L[6].rgb,cold=first?L[6].rgb:L[5].rgb;mid_=mix(mix(cold,hot,.35)*vec3(1.,.55,1.15),vec3(.34,.10,1.),.85);fire_=mix(hot,vec3(1.,.34,.04),.88);cold_=mix(cold,vec3(.06,.32,1.),.80);
  // what hangs on the depth alone. The nearer, the darker: the eye is drawn to the end, where all is light; and the end of the tube burns through all of it
  float far=smoothstep(1.5,12.,z),open=all0.y,blow_=1.+(all2.y>.01?smoothstep(1.,4.,z)*.8*all2.y*bump((z-all2.z)/.9):0.);
  // the far end lights the outer side of a bend, and its inner side lies in the shade
  vec2 to=tube(7.)/7.;blow_*=1.+clamp(dot(vec2(cos(a),sin(a)),to)*3.4,-.60,.40)*smoothstep(.3,1.6,z);
  float near_=smoothstep(.2,1.5,z);deep_=vec4((.50+1.05*far)*(.36+.64*near_)*all1.w*blow_,(.36+1.*far+.2*all0.x+.45*MID*near_)*(.36+.64*near_)*blow_,smoothstep(.04,mix(.46,.30,open),clamp(z/mix(DEEP,all0.z*1.9,open),0.,1.))*(1.-.35*open),all2.w*(layer==0?1.:(1.-smoothstep(all0.z*.42,all0.z*.97,z)*open)*.9*smoothstep(.12,.6,z)*smoothstep(2.1,.9,z)));
  // the open mouth is dark space and not a hole in the net: through a hole the folds behind it would show. The stars are drawn over it
  hole_=layer==0?smoothstep(all0.z*.42,all0.z*.97,z)*open:0.;
  if(layer==1)deep_.w*=pow(1.-min(1.,deep_.z*1.6),2.);
  end_=vec4(mix(fire_,vec3(1.,.96,.90),smoothstep(3.5,11.,z))*(2.1+.8*ARC),far*.22*(1.-.5*open));
  // the wall is twisted round the way, a screw, and it turns
  return vec4(at.x+all2.x*(s/ROAD*4.+LOOP)+in_*.31,s,z,in_);}`;
export const PAINT = PASS.replaceAll('{way}', 'in') + /* glsl */`
vec4 paint(vec4 w){
  float s=w.y/ROAD,cover=deep_.w;bool shred=w.w>.5;vec4 m=texture(M,vec2(w.x,s+w.w*.13));
  // the shreds inside: where there is no cloud nothing has to be worked out
  if(shred){cover*=smoothstep(.54-.10*all0.x,.86-.06*all0.x,m.a);if(cover<.01)discard;}
  float lit=m.r*1.5,fire=clamp((m.b+all1.z-.50)*4.5,0.,1.),seam=max(0.,1.-abs(m.a-.52)*7.);
  vec3 c=mix(cold_,mid_,clamp((m.g-.40)*3.8,0.,1.))*((.20+2.1*lit)*deep_.x*(1.-fire*min(1.,lit*2.6)))+fire_*(fire*(seam*seam*.25+3.2*lit)*deep_.y);
  if(all0.w>.002){vec2 d=vec2((fract(w.x-all1.x+.5)-.5)*5.,(w.y-all1.y)*.42);float spot=exp(-dot(d,d)*1.6),line=max(0.,1.-abs(texture(N,vec2(w.x*6.,s*36.)).r-.5)*13.);c+=mix(cold_,vec3(1),.75)*all0.w*spot*(line*line*3.2+.55*m.a);}
  c=mix(c,end_.rgb*mix(.42+1.1*lit,1.6,deep_.z*deep_.z),min(1.,deep_.z*1.15))+mix(fire_,mid_,.45)*end_.w;if(shred)c*=.80;
  // much light goes over to white
  c*=1.15;c=c*(1.+c*.32)/(1.+c);
  // the end goes out through deep blue
  if(hole_>0.)c=min(c,1.)*pow(vec3(1.-hole_),vec3(3.,4.2,1.9));
  return vec4(c,cover);}`;
