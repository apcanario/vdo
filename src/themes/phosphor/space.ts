// Four scenes of space and smoke. Each has two parts: its elements, as every scene of the theme, and `air`, a soft light that is reckoned for each
// point of the echo. L[9]: the arc of the scene (0 quiet, 1 its peak) and three slow drives, -1 to 1. L[8].z: how often it has gone round.
/** What both shaders know. */
export const BOTH = /* glsl */`
#define ARC L[9].x
#define SLOW L[9].yzw
// the way of the time tunnel: where its middle is at a depth
vec2 way(float z){float a=LOOP*TAU;return vec2(sin(z*.62+a+L[3].x*TAU)+.4*SLOW.x*z*.3,cos(z*.47-a+L[3].y*TAU)+.4*SLOW.y*z*.3)*(.037+.013*ARC)*z*z/(1.+z*.12);}
// how far the wall has turned at a depth
float curl(float z){return z*(.85+.30*SLOW.z+.35*MID)*(L[3].x>.5?1.:-1.);}
// the middle of galaxy m, 0 or 1. Two times in a round they go through each other
vec3 core(float m){float a=LOOP*TAU+PI*.5,s=m*2.-1.;return vec3(s*cos(a)*(.30+.05*SLOW.x),s*sin(a)*.13*(L[3].x>.5?1.:-1.)*max(1.,L[4].y*1.5)+s*.05*SLOW.y,1.35+s*sin(a)*.38);}
`;
export const SPACE = /* glsl */`
E passage(int i,int j){
  E e;float q=rnd(i,j),a=rnd(i+300,j)*TAU,fast=rnd(i+50,j+7)<.4?2.:1.,f=fract(q-LOOP*fast),z=.12+f*f*3.+f*3.4,big=pow(rnd(i+9,j+31),7.),r=.56*LARGE*(.80+.34*rnd(i+7,j+61))*(1.+.16*BASS),g=wave(z,5.5,.6),l=(.025+.05*ARC+.16*BASS+.12*g)*fast*(.5+z*.4),y=z+l;
  // arms of light on the wall: the elements stand closer there
  a=mix(a,floor(a/TAU*5.+.5)/5.*TAU,.12+.38*ARC)+LOOP*TAU;float b=a+curl(y);a+=curl(z);
  e.p=vec3(vec2(cos(a),sin(a))*r+way(z)-way(.12),z);e.q=vec3(vec2(cos(b),sin(b))*r+way(y)-way(.12),y);
  e.w=(.0013+.0045*big)*THICK;e.t=.10+z*.075+.16*rnd(i+5,j+5);e.b=smoothstep(0.,.10,f)*pow(1.-f,.8)*(.16+.95*big+.14*ARC)+1.0*g*(1.-f);e.s=0.;return e;}
// small sharp lights: each comes at once, goes out softly, and comes again in another place
E haze(int i,int j){
  E e;float lives=2.+floor(rnd(i+3,j)*5.),at=LOOP*lives+rnd(i,j+9),ph=fract(at);int life=int(mod(floor(at),lives));float few=rnd(i+life*101,j+40),lit=smoothstep(.80-.34*HIGH-.10*ARC,.86-.34*HIGH-.10*ARC,few),big=pow(rnd(i+life*7,j+3),5.),z=.7+1.3*rnd(i+life*13,j+77);
  vec2 c=vec2(rnd(i+life*31,j+11)-.5,rnd(i+life*17,j+23)-.5),d=vec2(cos(few*90.),sin(few*90.)+.8);vec3 p=vec3(c*vec2(L[4].x,L[4].y)*2.2*z,z);float out_=1.-pow(1.-ph,3.);p.xy+=d*out_*(.035+.05*MID);
  float shine=smoothstep(0.,.02,ph)*pow(1.-ph,4.);e.p=p;e.q=p+vec3(d*.008*pow(1.-ph,8.),0.);e.w=(.0015+.0030*big)*THICK;e.t=.08+.34*rnd(i+life,j+5);
  e.b=lit*shine*(1.6+1.6*big+1.4*HIGH)+.8*wave(length(p.xy)/z,1.1,.10)*step(.6,few);e.s=0.;return e;}
`;
export const AIR = /* glsl */`
float soft(vec2 p){return textureLod(N,p,0.).r;}
vec3 inks(float t){return mix(L[5].rgb,L[6].rgb,.5-.5*cos(TAU*(t+LOOP+.12*SLOW.x)));}
// the wall of the tunnel is smoke: two skins that turn against each other, and a light far ahead that shines through them
vec3 passageAir(vec2 p){
  vec2 c=(way(5.4)-way(.12))/5.4,q=p-c;float R=.56*LARGE*(1.+.16*BASS),z=clamp(R/max(length(q),.02),.2,5.4);for(int k=0;k<4;k++){q=p-(way(z)-way(.12))/z;z=mix(z,clamp(R/max(length(q),.02),.2,5.4),.6);}
  float r=length(q),a=(atan(q.y,q.x)-curl(z)-LOOP*TAU)/TAU,deep=log(z+.25)*.75;
  float w=soft(vec2(a*2.+.3,deep*.5-LOOP)),n=soft(vec2(a*2.+w*.16,deep-LOOP*2.)),m=soft(vec2(-a*3.+n*.20+.5*curl(z)/TAU*0.,deep*1.7+w*.3-LOOP*3.));
  float arms=.5+.5*cos(a*TAU*5.+w*6.),d=smoothstep(.50-.08*ARC,.98,n*.60+m*.40+arms*.20),thin=pow(max(0.,1.-abs(n-m)*3.4),5.);
  float near=smoothstep(.12,.75,z),far=exp(-z*.15),g=wave(z,5.5,.8);vec3 o=inks(n*.45+z*.055)*(d*d*(1.5+.7*ARC+.6*BASS)+thin*(.45+.35*ARC))*near*far*(1.+1.4*g);
  // far ahead, in the eye of it: small lights that flare up one after the other
  float flare=0.;for(int k=0;k<3;k++){float t=fract(LOOP*float(4+k)+float(k)*.37);flare+=smoothstep(0.,.06,t)*pow(1.-t,3.);}
  r=length(p-c);float eye=exp(-r*r*70.)*(.55+.5*ARC+.7*flare)+exp(-r*8.)*(.16+.22*ARC)*(.4+n);o+=L[5].rgb*eye+vec3(1)*eye*eye*.5;return o;}
// smoke that is lit from inside: three layers, each before the next, and lights that wander between them
vec3 hazeAir(vec2 p){
  vec3 o=vec3(0);float a=LOOP*TAU;p/=LARGE;p.x+=.05*MID*sin(p.y*9.+a*3.);
  vec2 s0=vec2(sin(a+L[3].x*TAU)*.24+.10*SLOW.x,cos(a+L[3].y*TAU)*.34*L[4].y+.06*SLOW.y),s1=vec2(cos(a*2.+L[3].z*TAU)*.28,sin(a+L[3].w*TAU)*.42*L[4].y+.08*SLOW.z);
  for(int k=0;k<3;k++){float f=float(k),s=.62-.13*f;vec2 at=p*s+vec2(f*.37+L[3].x,f*.61),u=at-vec2(0.,LOOP); // each part moves a whole number of tiles in a loop
   
    vec2 w=vec2(soft(at*.9-vec2(0.,LOOP)),soft(at.yx*.9+vec2(.43+LOOP,.43)))-.5;vec2 v=u+w*(.42+.10*SLOW.y+.12*ARC);float n=soft(v),b=soft(v*2.+vec2(.2,0.)+w*.3);
    float d=smoothstep(.42,.90,n*.74+b*.34);vec2 l=(k==1?s1:s0)-p;float dist=dot(l,l);
    // the side of a billow that looks to the light is brighter
    float edge=clamp((n-soft(v+normalize(l+1e-4)*.022))*10.+.40,0.,1.8),glow=exp(-dist*(9.-3.*ARC-1.5*BASS))*(1.7+.8*ARC+.9*BASS)+.085;
    vec3 c=inks(.10+f*.17+n*.30);o=o*(1.-d*.55)+c*d*edge*glow*(1.05-.17*f)+c*pow(d,3.)*exp(-dist*30.)*1.1;}
  float g=L[1].w*exp(-L[2].x*2.2)*.35;return o*(1.+g);}
vec3 air(vec2 p){float go=L[0].z,k=(1.-go)*(1.-go);int s=int(L[0].x);if(k<=0.||s<19)return vec3(0);vec3 o=s==19?passageAir(p):s==20?hazeAir(p):vec3(0);
  // weak light is deeper in its colour, strong light goes to white; a cut in each channel alone would make it grey
  float top=max(o.r,max(o.g,o.b)),to=1.-exp(-top*.95);vec3 hue=o/max(top,1e-4);hue=mix(hue*hue,hue,smoothstep(.05,.75,to));return mix(hue,vec3(1),.7*smoothstep(.62,.95,to))*to*k*L[4].z;}
`;
