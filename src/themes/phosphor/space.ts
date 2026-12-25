// Four scenes of space and smoke. Each has two parts: its elements, as every scene of the theme, and `air`, a soft light that is reckoned for each
// point of the echo. L[9]: the age of the scene in seconds, and how
// full it is (0 quiet, 1 its peak). L[10]: three slow drives, -1 to 1.
/** What both shaders know. */
export const BOTH = /* glsl */`
#define ARC L[9].y
#define SLOW L[10].xyz
// the way of the time tunnel: where its middle is at a depth
vec2 way(float z){float a=LOOP*TAU+LIFE*.17;return vec2(sin(z*.40+a+L[3].x*TAU)+.4*SLOW.x*z*.3,cos(z*.31-a+L[3].y*TAU)+.4*SLOW.y*z*.3)*(.034+.03*ARC+.014*W(43.,.2))*z*z/(1.+z*.12);}
// how far the wall has turned at a depth
float curl(float z){return z*(.85+.30*SLOW.z+.35*MID)*(L[3].x>.5?1.:-1.);}
// the middle of galaxy m, 0 or 1. Two times in a round they go through each other
vec3 core(float m){float a=LOOP*TAU+PI*.5+LIFE*.21,s=m*2.-1.,w=1.3*SLOW.y,x=cos(w),y=sin(w);w+=1.25*smoothstep(1.,1.3,L[4].y/L[4].x);x=cos(w);y=sin(w);vec3 c=vec3(s*cos(a)*(.30+.13*W(47.,.3))*max(1.,L[4].y*1.7),s*sin(a)*.13*(L[3].x>.5?1.:-1.)+s*.05*SLOW.y,1.5-.42*ARC*ARC+.28*W(67.,.6)+s*sin(a)*.38)+vec3(.13*W(73.,.1)*L[4].x*2.,.13*W(59.,.35)*L[4].y*2.,0.);return vec3(c.x*x-c.y*y,c.x*y+c.y*x,c.z);}
// the lights in the smoke: one wanders, one stays in the lower half
vec2 lamp(int k){float a=LOOP*TAU;return k==0?vec2(sin(a+L[3].x*TAU)*.16+.20*SLOW.x,.16*L[4].y+cos(a+L[3].y*TAU)*.12+.22*SLOW.y*L[4].y):vec2(cos(a+L[3].z*TAU)*.14-.20*SLOW.z,-.42*L[4].y+sin(a+L[3].w*TAU)*.09+.12*SLOW.x);}
`;
export const SPACE = /* glsl */`
E passage(int i,int j){
  E e;float q=rnd(i,j),a=rnd(i+300,j)*TAU,fast=rnd(i+50,j+7)<.4?2.:1.,f=fract(q-LOOP*fast),z=.12+f*f*3.+f*3.4,big=pow(rnd(i+9,j+31),7.),r=(.58+.32*W(43.,.1)*(.5+ARC))*LARGE*(.80+.34*rnd(i+7,j+61))*(1.+.16*BASS),g=wave(z,5.5,.6),l=(.025+.05*ARC+.16*BASS+.12*g)*fast*(.5+z*.4),y=z+l;
  // arms of light on the wall: the elements stand closer there
  a=mix(a,floor(a/TAU*5.+.5)/5.*TAU,.10+.75*smoothstep(.2,.95,.5+.5*W(53.,.55)))+LOOP*TAU;// a streak lies where its point has just been
  float b=a-TAU*l/((6.*f+3.4)*fast)+curl(y);a+=curl(z);
  e.p=vec3(vec2(cos(a),sin(a))*r+way(z)-way(.12),z);e.q=vec3(vec2(cos(b),sin(b))*r+way(y)-way(.12),y);
  e.w=(.0013+.0045*big)*THICK*smoothstep(.0,.9,z);e.t=.10+z*.075+.16*rnd(i+5,j+5);e.b=smoothstep(.02,.20,f)*pow(1.-f,.8)*(.16+.95*big+.14*ARC)+1.0*g*(1.-f);e.s=0.;return e;}
// small sharp lights: each comes at once, goes out softly, and comes again in another place
E haze(int i,int j){
  E e;float lives=2.+floor(rnd(i+3,j)*5.),at=LOOP*lives+rnd(i,j+9),ph=fract(at);int life=int(mod(floor(at),lives));float few=rnd(i+life*101,j+40),lit=smoothstep(.90-.40*HIGH-.12*ARC,.93-.40*HIGH-.12*ARC,few),big=pow(rnd(i+life*7,j+3),5.),z=.7+1.3*rnd(i+life*13,j+77);
  vec2 c=vec2(rnd(i+life*31,j+11)-.5,rnd(i+life*17,j+23)-.5),d=vec2(cos(few*90.),sin(few*90.)+.8);// two of three spring up near a light
  float at_=rnd(i+life*5,j+91);vec2 o=at_<.66?lamp(at_<.36?0:1)/LARGE+(vec2(rnd(i+life*3,j+61),rnd(i+life*23,j+67))+c-.5)*.62:c*vec2(L[4].x,L[4].y)*2.2;vec3 p=vec3(o*z,z);float out_=1.-pow(1.-ph,3.);p.xy+=d*out_*(.035+.05*MID);
  float shine=smoothstep(0.,.02,ph)*pow(1.-ph,4.);e.p=p;e.q=p+vec3(d*.008*pow(1.-ph,8.),0.);e.w=(.0013+.0017*big)*THICK*(1.+.7*pow(1.-ph,16.));e.t=.08+.34*rnd(i+life,j+5);
  e.b=lit*shine*(2.2+2.*big+1.4*HIGH)*(1.+2.5*pow(1.-ph,24.))+.8*wave(length(p.xy)/z,1.1,.10)*step(.6,few);e.s=0.;return e;}
// figures of our own: 12 groups of stars. Lines find their stars one after the other, hold, and leave again; then the group is another one
// Star 0 to 5 are a path that turns softly, 6 and 7 leave it at the third star, 8 at the fifth: so the lines of a figure hardly cross.
int before(int k){return k<6?k-1:k==6?2:k==7?6:4;}
vec4 star(int g,int k,float turns){int s=g*977+int(turns)*131,main=k<6?k:k==8?4:2;float a=rnd(s,1)*TAU;vec2 dir=vec2(cos(a),sin(a)),p=-dir*.17;
  for(int n=0;n<5;n++){a+=(rnd(s+n,2)-.5)*2.3;if(n<main)p+=vec2(cos(a),sin(a))*(.055+.055*rnd(s+n,3));if(n+1==main&&k>5)break;}
  if(k>5){float side=rnd(s,9)<.5?1.:-1.;a+=side*(k==8?-1.35:1.35);p+=vec2(cos(a),sin(a))*(.06+.04*rnd(s,k));if(k==7){a-=side*.8;p+=vec2(cos(a),sin(a))*(.05+.04*rnd(s,k+3));}}
  p+=(.007+.022*MID)*vec2(sin(LOOP*TAU+rnd(s,k+20)*TAU),cos(LOOP*TAU+rnd(s,k+40)*TAU));return vec4(p,.10*(rnd(s,k+60)-.5),rnd(s,k+80));}
E chart(int i,int j){
  E e;e.s=0.;e.w=.0018*THICK;float yaw=.20*sin(LOOP*TAU+L[3].x*TAU)+.14*SLOW.x,lean=.10*cos(LOOP*TAU+L[3].y*TAU)+.05*SLOW.y;
  if(j%4==0){int g=j/4;float at=max(0.,L[9].x)/17.+float(g)*.618+L[3].z,ph=fract(at),turns=mod(floor(at),64.),z=.95+.85*rnd(g,int(L[3].w*50.)+7);
    // a place of its own for each: three beside each other, four one over the other, or the other way round where the picture lies
    vec2 cell=L[4].y>=L[4].x?vec2(float(g%3)/2.-.5+.16*float(g/3%2)-.08,float(g/3)/3.-.5):vec2(float(g/3)/3.-.5,float(g%3)/2.-.5);vec3 mid=vec3((cell+.05*(vec2(rnd(g,8),rnd(g,9))-.5))*vec2(L[4].x,L[4].y)*1.26*z,z);mid.xy*=1.+.03*SLOW.z;float big=LARGE*(1.05+.35*rnd(g,5)),show=smoothstep(0.,.10,ph)*smoothstep(.80,.68,ph);
    if(i<72){int l=i/8,k=min(l+1,8),from=before(k);vec4 a=star(g,from,turns),b=star(g,k,turns);float n=float(i%8)/8.,m=n+.125,born=.08+float(l)*.035,grow=smoothstep(born,born+.09,ph),go=smoothstep(.50+float(l)*.016,.62+float(l)*.016,ph);
      // a line grows out of its star to the next one, and goes the same way
      float x=clamp(n,go,grow),y=clamp(m,go,grow);e.p=mid+mix(a.xyz,b.xyz,x)*big;e.q=mid+mix(a.xyz,b.xyz,y)*big;e.t=.10+.25*rnd(g,3)+.1*n;e.s=-1.;e.w=.0014*THICK;e.b=l>7?0.:(y-x)*8.*(.42+.22*ARC+.30*BASS+1.1*bump((m-grow)*5.)*(1.-grow));}
    else{int k=(i-72)%12;vec4 a=star(g,min(k,8),turns);bool arm=i>=84;float s=arm?1.:0.;e.p=e.q=mid+a.xyz*big;float shine=pow(a.w,2.);if(k>8){e.b=0.;}else{e.b=show*(.75+.7*shine+.5*BASS+.4*ARC);e.w=(.0036+.0052*shine)*THICK*(1.+.3*BASS);
        // the bright ones have a small cross of light
        if(arm){vec3 d=k%2==0?vec3(1,0,0):vec3(0,1,0);float n=(.012+.022*shine+.02*HIGH)*(.6+.8*shine);e.p-=d*n;e.q+=d*n;e.w=.0011*THICK;e.b*=.55*step(.35,a.w);}}e.t=.05+.3*a.w;}
  }else{ // the others are the sky, far and near
    float z=.75+3.6*rnd(i,j),big=pow(rnd(i+9,j+31),12.),tw=.65+.35*sin(TAU*(LOOP*floor(2.+rnd(i,j+3)*5.)+rnd(i+1,j)));e.p=vec3((rnd(i+3,j)-.5)*L[4].x*2.7*z,(rnd(i,j+17)-.5)*L[4].y*2.5*z,z);e.p.y+=.05*sin(e.p.x*3.+LOOP*TAU)*ARC;e.q=e.p;e.w=(.0016+.0055*big)*THICK*z*.7;e.t=rnd(i+5,j+5)*.42;e.b=(.24+.9*big)*tw*(1.+1.6*HIGH*step(.75,rnd(i+2,j+8)));}
  float g=wave(length(e.p.xy)/e.p.z,1.1,.16);e.b*=1.+3.2*g;e.p.xy*=1.+.05*g;e.q.xy*=1.+.05*g;for(int k=0;k<2;k++){vec3 p=k==0?e.p:e.q;p.xz=turn(p.xz-vec2(0,1.6),yaw)+vec2(0,1.6);p.yz=turn(p.yz-vec2(0,1.6),lean)+vec2(0,1.6);if(k==0)e.p=p;else e.q=p;}return e;}
// two swarms of points. Each is a flock that wanders, winds itself into arms and lets go again; they pass through each other
E swarm(int i,int j){
  E e;float m=float(i%2),s=m*2.-1.;int n=i/2;float seed=rnd(n+int(m)*400,j),wind=.62+.38*ARC,r=.02+.46*pow(seed,.85),arm=floor(rnd(n+90,j)*(2.+m))/(2.+m)*TAU,loose=(rnd(n+17,j+5)+rnd(n+31,j+9)-1.)*mix(2.4,.62,wind);
  vec3 c=core(m),o=core(1.-m);float a=arm+loose-log(r+.05)*mix(.5,1.9,wind)*s+s*LOOP*TAU,high=(rnd(n+3,j+60)-.5)*(.05+.22*(1.-wind))*(1.-r);r=mix(r,.30+.10*(seed-.5),.8*smoothstep(.35,.95,.5+.5*W(59.,m*.4+.1)));vec3 p=vec3(cos(a)*r,high,sin(a)*r)*LARGE*(1.+.35*W(41.,m*.5+.2))*(1.+.20*BASS);
  // the flock: neighbours are carried the same way
  float f=(.022+.055*(1.-wind)+.05*MID);p+=f*vec3(sin(p.z*13.+LOOP*TAU+m*2.),sin(p.x*11.-LOOP*TAU*2.),sin(p.x*9.+p.y*17.+LOOP*TAU));
  p.yz=turn(p.yz,-.95+.75*m+.55*SLOW.z);p.xy=turn(p.xy,s*.55+.7*SLOW.x);p+=c;
  // near the other one, the outer points are drawn over to it
  vec3 d=o-p;float near=exp(-dot(o-c,o-c)*7.);p+=d*near*.34*smoothstep(.12,.45,r)*(.4+.6*rnd(n,j+44));
  float g=wave(length(p-c),.62,.07),big=pow(rnd(n+9,j+31),14.);e.p=e.q=p;e.w=(.0017+.0062*big)*THICK;e.s=0.;e.t=(m>.5?.5:0.)+r*.16*(m>.5?-1.:1.);e.b=.34*smoothstep(.50,.30,r)+.06+1.15*exp(-r*8.)+.8*big+1.5*HIGH*step(.88,rnd(n+7,j+3))+1.3*g+.35*near;e.b*=.85+.35*ARC;
  // some of the points are the far sky
  if(i%12==5){float far=rnd(i,j+7);e.p=e.q=vec3((rnd(i+3,j)-.5)*L[4].x*2.3,(rnd(i,j+17)-.5)*L[4].y*2.3,1.)*3.;e.w=.0034*(1.+1.5*pow(far,9.))*THICK;e.b=(.16+.5*pow(far,6.))*(1.+HIGH);e.t=far*.4;}return e;}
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
  vec2 s0=lamp(0)/LARGE,s1=lamp(1)/LARGE,round_=.05*vec2(sin(a),cos(a));
  for(int k=0;k<3;k++){float f=float(k),s=.62-.13*f;
    // one layer rises, one goes aside, one stands and turns: each a whole number of tables in a loop. The billows go with their layer and change slowly
    vec2 u=p*s*(1.+.16*SLOW.z)+vec2(.30*SLOW.x+f*.10*SLOW.y,.22*SLOW.y)+vec2(f*.37+L[3].x,f*.61)-(k==0?vec2(0.,LOOP):k==1?vec2(0.):vec2(LOOP,0.));
    vec2 w=vec2(soft(u+round_),soft(u.yx+.43-round_))-.5,v=u+w*(.38+.10*SLOW.y+.10*ARC);float n=soft(v),b=soft(v*2.+vec2(.2,0.)+w*.3);
    float d=smoothstep(.40,.92,n*.74+b*.34);vec2 l=(k==1?s1:s0)-p;float dist=dot(l,l);
    // the side of a billow that looks to the light is brighter
    float edge=clamp((n-soft(v+normalize(l+1e-4)*.022))*10.+.40,0.,1.8),glow=exp(-dist*(9.5-3.*ARC-1.5*BASS))*(2.1+.8*ARC+.9*BASS)+.10;
    vec3 c=inks(.10+f*.17+n*.30);o=o*(1.-d*.55)+c*d*edge*glow*(1.05-.17*f)+c*pow(d,3.)*exp(-dist*30.)*.7;}
  float g=L[1].w*exp(-L[2].x*2.2)*.9+L[8].x*.35;return o*(1.+g);}
// far behind the figures: a breath of dust
vec3 chartAir(vec2 p){float a=LOOP*TAU;vec2 u=p*.42+vec2(L[3].x+.03*sin(a),L[3].y+.03*cos(a)),w=vec2(soft(u*1.3),soft(u.yx*1.3+.3))-.5;float n=soft(u+w*.35+vec2(.02*SLOW.x,0.)),b=soft(u*2.6+w*.5),band=exp(-pow(dot(p,normalize(vec2(.5+.3*SLOW.y,1.)))*1.7+.25*(n-.5),2.));return inks(.15+n*.5)*pow(smoothstep(.35,.95,n*.7+b*.35),1.6)*band*(.34+.22*ARC+.2*BASS+.5*wave(length(p),1.1,.22));}
vec3 swarmAir(vec2 p){vec3 o=vec3(0);float n=soft(p*.8+vec2(.05*sin(LOOP*TAU),L[3].x)),apart=length(core(0.)-core(1.));for(int k=0;k<2;k++){vec3 c=core(float(k));vec2 d=p-c.xy/c.z;float q=dot(d,d);vec3 ink=k==0?L[5].rgb:L[6].rgb;o+=ink*(exp(-q*160.)*(.60+.35*ARC+.5*BASS)+exp(-q*13.)*(.17+.10*ARC+.12*BASS)*(.35+1.1*n));}return o*(1.+.35*exp(-apart*apart*6.));}
vec3 air(vec2 p){float go=L[0].z,k=(1.-go)*(1.-go);int s=int(L[0].x);if(k<=0.||s<19)return vec3(0);vec3 o=s==19?passageAir(p):s==20?hazeAir(p):s==21?chartAir(p):swarmAir(p);
  // weak light is deeper in its colour, strong light goes to white; a cut in each channel alone would make it grey
  float top=max(o.r,max(o.g,o.b)),to=1.-exp(-top*.95);vec3 hue=o/max(top,1e-4);hue=mix(hue*hue,hue,smoothstep(.05,.75,to));return mix(hue,vec3(1),(s==19?.7:.28)*smoothstep(.62,.95,to))*to*k*L[4].z;}
`;
