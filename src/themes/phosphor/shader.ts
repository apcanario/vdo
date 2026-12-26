// The shader of the theme: where each of the elements stands. An element is a short stroke of light, a point or a sign; a scene is an order of all
// of them, so any scene becomes any state when each element goes to its new place. Lengths are in shorter sides of the picture at a depth of 1;
// the eye is at 0 and looks along z.
/** vec4 of numbers, and the elements: COLS along a row, ROWS rows. */
import { HANDS } from '../../engine/feel.ts';
import { AIR, BOTH, SPACE } from './space.ts';
import { MADE, PAINT, PLACE, RINGS, SIDES } from './tunnel.ts';
import { FEEL } from './feel.ts';
/** The first row for the hand of Play (touch.ts). */ export const HAND = 11;
export const SIZE = HAND + HANDS, COLS = 96, ROWS = 48;
/** What an order is called in the numbers. 1 to 3 are the states that scenes share; 0 is away. */
export const KIND = { away: 0, one: 1, dots: 2, lines: 3, shaft: 10, dunes: 11, ribbon: 12, meter: 13, drift: 14, script: 15, orb: 16, whirl: 17, cable: 18, passage: 19, haze: 20, chart: 21, swarm: 22 } as const;
/* 0: scene, state, from one to the other, the order in which they go  1: bass, middle, high, beat  2: seconds since the beat, density, size, beats since home
   3: four numbers of this visit  4: half of the width and height, light of all, beats of the loop  5: form  6: accent, length of the echo
   7: the echo: larger, turned, moved  8: a pulse of its own, its age  9: the age of the scene in seconds, how full it is  10: three slow drives, how much of the echo is uncovered between two steps */
const NAMES = /* glsl */`
#define TAU 6.2831853
#define PI 3.14159265
#define BASS L[1].x
#define MID L[1].y
#define HIGH L[1].z
#define FLOW L[2].w
#define LOOP (FLOW/L[4].w)
// how far the colours of a scene have gone over into each other. The two swarms keep their own
#define DRIFT (int(L[0].x)==22?.03*sin(LOOP*TAU):.45*W(43.,0.)+.3*W(71.,.3))
#define THICK pow(4.,L[2].z-.5)
#define LARGE pow(1.8,L[2].z-.5)
float bump(float x){return exp(-x*x);}
vec2 turn(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
#define LIFE L[9].x
#define FULL L[9].y
// the slow drives (src/engine/life.ts has the same ones): from -1 to 1 and back in p seconds; and a list of six, where it rests at each number and goes on to the next
float W(float p,float a){return sin(TAU*(fract(LIFE/p)+a));}
vec2 station(float every,float move,float at){float x=max(0.,LIFE)/every+at,i=floor(x),k=clamp((x-i-1.+move/every)*every/move,0.,1.);return vec2(mod(i,6.),k*k*k*(k*(6.*k-15.)+10.));}
float among(vec3 a,vec3 b,float every,float move,float at){float l[6]=float[6](a.x,a.y,a.z,b.x,b.y,b.z);vec2 s=station(every,move,at);int i=int(s.x);return mix(l[i],l[(i+1)%6],s.y);}
// a blow runs through each scene as a wave: how much of it is at the distance d. Without sound the scene has a pulse of its own
float wave(float d,float speed,float wide){return L[1].w*exp(-L[2].x*2.2)*bump((d-L[2].x*speed)/wide)+L[8].x*bump((d-L[8].y*speed)/wide);}
${BOTH}`;
export const ELEMENT = /* glsl */`
${NAMES}const float C=${COLS}.,R=${ROWS}.;
struct E{vec3 p,q;float w,t,b,s;};
float rnd(int a,int b){uint n=uint(a+911)*1597334673u^uint(b+77)*3812015801u;n^=n>>15;n*=2146121005u;n^=n>>13;n*=1597334677u;n^=n>>16;return float(n>>8)/16777216.;}
// fewer rows when Density is low: every other one goes first, then every other one of the rest
float rank(int j){return j%8==0?0.:j%4==0?.25:j%2==0?.5:.8;}
float there(int j){return clamp((L[2].y-rank(j))/.2+1.,0.,1.);}
float glint(int i,int j){return HIGH*step(.86,rnd(i*7+3,j*5+1));}

vec3 one(float i,int j,out float t,out float b){float a=TAU*i/C+PI*.5,r=(.29+(float(j)/R-.5)*.05)*LARGE*(1.+.22*BASS);t=.04+.3*float(j)/R;b=.42;return vec3(cos(a)*r,sin(a)*r,1.);}
// dots and lines stand on a sheet that bends away from the eye, brighter in its middle
vec3 sheet(float x,float y){float z=1.+.30*x*x+.55*y*y+.22*sin(x*2.2+y*2.6);return vec3(x*L[4].x*1.25,(y+.10*sin(x*PI))*L[4].y*1.3,1.)*z*vec3(.92,.92,1.);}
vec3 lines(float i,int j,out float t,out float b){float x=(i/(C-1.)-.5)*2.,y=((float(j)+.5)/R-.5)*2.;t=.02+.2*float(j)/R;b=.18+.75*bump(length(vec2(x*.8,y))*1.15);return sheet(x,y);}

vec3 bend(float z){return vec3(vec2(W(23.,L[3].x)*sin(z*.4+1.)+.6*sin(z*.55+LIFE*.11),W(31.,L[3].y)*cos(z*.3)+.6*cos(z*.42-LIFE*.09))*(.022+.05*FULL)*z*z*(1.+.6*MID),0.);}
// a shaft that the eye falls through: its walls go from round to three, four, six sides; it winds, bends, gets wide, and ribs swell in it
vec3 shaft(float i,int j,out float t,out float b){
  float f=fract((float(j)-FLOW*4.)/R),z=.2+f*f*2.2+f*4.6,a=TAU*i/C,g=wave(z,5.5,.55);
  float at=floor(L[3].z*3.);vec2 s=station(41.,12.,at);const float N[6]=float[6](6.,3.,4.,8.,3.,5.);float A=N[int(s.x)],B=N[(int(s.x)+1)%6],side=s.y<.5?A:B;
  float corner=mix(cos(PI/A)/cos(mod(a,TAU/A)-PI/A),cos(PI/B)/cos(mod(a,TAU/B)-PI/B),s.y),r=(.62+.26*W(53.,.1)*(.4+FULL))*LARGE*mix(1.,corner,.85*smoothstep(.2,.7,.5+.5*W(67.,.3)))*(1.+(.05+.20*FULL)*sin(a*side*step(abs(s.y-.5),.499)+z*among(vec3(2.4,5.,1.2),vec3(8.,3.,6.),37.,12.,0.)+LIFE*.8)*(1.+2.*MID)+.22*BASS*bump(z-1.2)+.14*g);
  vec3 p=vec3(turn(vec2(cos(a),sin(a))*r,z*(.55*W(59.,L[3].x)*(.4+FULL)+.5*MID)+LIFE*.10),z)+bend(z)-bend(.2);
  float dash=mix(1.,smoothstep(.35,.65,.5+.5*sin(TAU*(i/C*among(vec3(6,12,4),vec3(8,3,16),47.,9.,0.)+float(j)*.25))),smoothstep(-.1,.7,W(43.,.6)));t=z*.13+.25-.25*cos(a*3.);b=smoothstep(0.,.1,f)*pow(1.-f,1.4)*mix(.34,1.35,dash)*mix(.85,1.1,FULL)+1.5*g*(1.-f);return p;}

float hills(float x,float w){float a=w*TAU,k=1.+.45*W(71.,.2);x*=k;return .5+.22*sin(x*2.1+a*3.+L[3].x*TAU)+.16*sin(x*3.7-a*5.+L[3].y*TAU)+.10*sin(x*7.9+a*11.)+.05*sin(x*15.+a*17.);}
// one row in eight is the sky: points of light
vec3 dunes(float i,int j,out float t,out float b){
  float tall=max(1.,L[4].y*1.35);
  if(j%8==6){int k=int(i);float x=(fract(rnd(k,j)+LIFE*.0016*(1.+2.*rnd(k+2,j)))-.5)*2.4*max(.5,L[4].x),y=pow(rnd(k+7,j+9),1.4)*L[4].y*1.1;t=.1+.4*rnd(k,j+3);b=(.12+.75*pow(rnd(k+4,j),6.))*(1.35-.6*FULL+.5*sin(LIFE*(.5+rnd(k,j+40))+rnd(k+1,j)*TAU))*step(-.49,x/2.4/max(.5,L[4].x))*(1.+2.*HIGH*step(.7,rnd(k,j+20)))*smoothstep(0.,.25,y);return vec3(x,y,1.);}
  float n=float(j-(j+1)/8),f=fract((n-FLOW*2.625)/42.),z=.40+f*f*2.2+f*2.6,x=(i/(C-1.)-.5)*(.8+z*2.1)*max(1.,L[4].x*1.5),d=length(vec2(x,z-.4)),g=wave(d,2.6,.32);
  // from a flat sea to a pass between mountains: the valley wanders and closes, the ground swells in long waves, the eye rises over it
  float open=.5+.5*W(61.,.65),wall=mix(1.,smoothstep(.05,1.3,abs(x+(.35+.3*W(37.,0.))*sin(z*.8+LIFE*.05+L[3].z*TAU))),open),h=hills(x,n/42.)*(.10+1.15*wall)*(mix(.30,1.05,FULL)+.12*W(29.,.3)+.6*BASS)+(.03+.16*FULL)*sin(z*2.1-LIFE*.55+x*1.4*W(47.,0.))+.05*MID*sin(x*14.+LOOP*TAU*4.)+.15*g;
  t=h*.62+f*.15;b=smoothstep(0.,.05,f)*pow(1.-f,.9)*(.42+1.25*h)*mix(1.7,1.,FULL)+.9*g;float up=W(83.,.55);vec3 q=vec3(x,(h*tall-(.46+.20*up)*tall)*LARGE+z*(.10+.10*up)*tall-.04,z);q.xy=turn(q.xy,.20*W(53.,L[3].x)*(.3+FULL));q.x+=.35*W(97.,0.)*z*.4;return q;}

// a cloth of light that waves, twists more and more, parts into two and three, and turns to stand upright
vec3 ribbon(float i,int j,out float t,out float b){
  int part=j%3;float cut=smoothstep(.15,.85,.5+.5*W(79.,L[3].w*.4+.7)),two=float(part)*cut,x=i/(C-1.)-.5,s=(float(j)+.5)/R-.5,a=LIFE*.42+two*2.1+L[3].x*TAU,g=wave(abs(x)*2.,1.5,.2);
  float k=TAU*(.55+.5*L[3].y+.45*W(67.,.2)),y=(mix(.12,.34,FULL)+.12*BASS)*sin(x*k*1.5+a)+(.05+.07*FULL)*sin(x*k*3.1-a*1.7),z=1.35+.42*cos(x*k*1.2+a*.8+1.),q=x*(1.5+9.*(.5+.5*W(89.,.72))+2.*L[3].z)+a*.9+two*PI*.33,wide=(mix(.26,.72,.5+.5*W(41.,.4))*mix(.8,1.2,FULL)+.35*BASS)*LARGE*mix(1.,.62,cut);
  y+=(.06*MID+.02*FULL)*sin(x*46.+float(j)*.55+LOOP*TAU*3.)*(1.-x*x*3.)+.14*g*sin(s*9.)+cut*(float(part)-1.)*.22;
  float comb=mix(1.,.25+.95*step(.5,fract(float(j/3)*.25+.1)),smoothstep(.2,.8,W(57.,.5)));t=s*.8+two*.3+x*.4;b=(.35+.75*abs(cos(q)))*smoothstep(1.95,.85,z)*(.55+.9*pow(abs(s)*2.,3.))*comb+1.1*g;
  vec3 p=vec3(x*2.*max(L[4].x,.5)*2.5,y*max(1.,L[4].y*1.15)+s*wide*cos(q),z+s*wide*sin(q));p.xy=turn(p.xy,among(vec3(0.,.5,0.),vec3(-.6,1.2,.3),43.,15.,0.)+.15*W(31.,0.));return p;}

float level(float n,float d){float a=LOOP*TAU,m=abs(n),h=mix(.10,.42,FULL);return clamp(h+(.08+.12*FULL)*(sin(n*(5.+2.*W(61.,0.))+LIFE*.7+d*1.3+L[3].x*TAU)+.8*sin(n*(9.+5.*W(43.,.3))-LIFE*1.1+L[3].y*TAU))+.05*sin(n*23.+a*3.)+.26*bump((n-1.3*W(17.,0.))/.22)*smoothstep(.2,.7,.5+.5*W(53.,.6))+.62*BASS*bump(m/.34)+.55*MID*bump((m-.5)/.22)*(.7+.3*sin(n*31.+a))+.6*HIGH*bump((m-.9)/.18)*(.6+.4*sin(n*57.))+.28*wave(m,1.1,.16),.03,1.);}

// a body of lines: smooth, then with hills, then with horns; its rings open like a gyroscope; it comes near until the eye is at its skin
vec3 orb(float i,int j,out float t,out float b){
  float a=TAU*i/C,l=(float(j-(j+5)/8)+.5)/42.,la=(l-.5)*PI,g=wave(l,.95,.09),yaw=LIFE*.26;bool ring=j%8==2;
  vec3 p;float r=.40*LARGE*mix(.72,1.38,FULL*FULL)*(1.+.08*W(37.,0.)+.16*BASS);
  if(ring){float q=float(j/8);r*=1.34+.055*q;a+=q;p=vec3(cos(a)*r,.02*sin(a*3.+LOOP*TAU),sin(a)*r);float o=smoothstep(.1,.9,.5+.5*W(71.,.66))*(q-2.5)*.62;p.yz=turn(p.yz,o+LIFE*.07*sign(q-2.5)*step(.001,abs(o)));p.xy=turn(p.xy,o*1.3);t=.5+q*.03;}
  else{float n=cos(la)*sin(a*3.+la*4.+LIFE*.31)*cos(la*3.+LIFE*.23+L[3].x*TAU)+.5*cos(la)*sin(a*6.-la*5.-LIFE*.47+L[3].y*TAU),spike=pow(max(0.,sin(a*4.+LIFE*.17)*sin(la*among(vec3(5,3,7),vec3(4,9,6),53.,15.,0.)+LIFE*.29)),3.);r*=1.+(.04+.22*FULL)*n+.75*cos(la)*spike*smoothstep(.2,.95,.5+.5*W(61.,.62))+.18*W(47.,.3)*sin(la*2.)+.11*MID*cos(la)*sin(a*12.+la*9.)+.24*g;p=vec3(cos(la)*cos(a),sin(la),cos(la)*sin(a))*r;t=n*.16+l*.25;}
  p.xz=turn(p.xz,yaw);p.yz=turn(p.yz,.45+.7*W(83.,L[3].z*.3));p.xy=turn(p.xy,(L[3].w-.5)*1.2+.8*W(59.,0.));float face=clamp(.5-p.z/(r*2.),0.,1.);b=(ring?.55:.12+1.0*face*face)+1.2*g;return p+vec3(.12*W(43.,0.)*L[4].x,.14*W(67.,.2)*L[4].y,1.25);}

// a knot that is tied in another way every 47 seconds; the cable swells, opens into three strands, and the eye goes in between them
vec3 knot(float u,float a,float b){return vec3(cos(a*u)*(1.+.42*cos(b*u)),sin(a*u)*(1.+.42*cos(b*u)),.55*sin(b*u));}
vec3 cable(float i,int j,out float t,out float b){
  const vec2 K[6]=vec2[6](vec2(2,3),vec2(3,2),vec2(1,4),vec2(2,5),vec2(1,2),vec2(3,4));vec2 s=station(47.,15.,floor(L[3].x*3.)),A=K[int(s.x)],B=K[(int(s.x)+1)%6];
  #define KNOT(u) mix(knot(u,A.x,A.y),knot(u,B.x,B.y),s.y)
  float u=TAU*i/C,f=TAU*(float(j)+.5)/R,g=wave(abs(mod(i/C+.5,1.)-.5)*2.,.9,.12),open=smoothstep(.1,.9,.5+.5*W(113.,L[3].z*.3+.62))*(.45+.3*FULL),strand=TAU*float(j%3)/3.+u*4.+LIFE*.35;
  vec3 c=KNOT(u),d=normalize(KNOT(u+.02)-c),n=normalize(cross(d,vec3(.31,.2,.93))),m=cross(d,n);float r=(mix(.055,.27,FULL)*(1.+.25*W(29.,.1))*(1.-.55*open)+.09*BASS+.05*MID*sin(u*9.+LOOP*TAU*2.)+.12*g)*(1.+.28*FULL*sin(u*among(vec3(3,4,2),vec3(5,3,4),61.,18.,0.)+LIFE*.9));f+=u*2.+LOOP*TAU;
  vec3 p=c+(n*cos(strand)+m*sin(strand))*open*(.16+.16*FULL)+(n*cos(f)+m*sin(f))*r;p*=.30*LARGE*(mix(.92,1.75,FULL*FULL)+.16*W(67.,.4));
  p.xz=turn(p.xz,LIFE*.21+.6*W(37.,0.)+L[3].y*TAU);p.yz=turn(p.yz,.95*W(101.,L[3].z*.2)-.3);p.xy=turn(p.xy,LIFE*.13);
  float runs=1.+floor(among(vec3(1,2,1),vec3(3,1,2),53.,.1,0.)+.5),run=fract(i/C*runs-LOOP*4.);t=.25-.25*cos(u*2.)+.12*cos(f)+open*float(j%3)*.17;
  b=(.22+.45*smoothstep(.25,-.25,p.z))*mix(1.5,.5,L[2].y)*mix(1.25,.8,FULL)*pow(THICK,-.4)+(.45+.5*FULL)*pow(run,5.)*smoothstep(1.,.96,run)+(1.1-.6*FULL)*g;return p+vec3(0,0,1.);}

${SPACE}
#define ALONG(name) {float a,b2;e.p=name(float(i),j,e.t,e.b);e.q=name(float(i)+1.,j,a,b2);e.w=.0021*THICK;e.s=-1.;}
// the three states stand for themselves: so the shader holds each scene one time, and is made in half the time
E state(int kind,int i,int j){
  // e.s: 1 and more a sign, -1 a stroke that goes on in the next one
  E e;e.w=.003*THICK;e.t=0.;e.b=0.;e.s=0.;e.p=e.q=vec3(0,0,1);float I=float(i),J=float(j);
  if(kind==1)ALONG(one)
  else if(kind==3){ALONG(lines)if(i==${COLS - 1})e.b=0.;}
  else if(kind==2){bool up=L[4].y>L[4].x;float x=up?(J+.5)/R:(I+.5)/C,y=up?(I+.5)/C:(J+.5)/R;e.p=e.q=sheet(x*2.-1.,y*2.-1.);e.w=.0038*THICK;e.t=.1+.3*y;e.b=(.25+.95*bump(length(vec2(x-.5,y-.5))*2.1))*there(i);}
  return e;}
E order(int kind,int i,int j){
  // e.s: 1 and more a sign, -1 a stroke that goes on in the next one
  E e;e.w=.003*THICK;e.t=0.;e.b=0.;e.s=0.;e.p=e.q=vec3(0,0,1);float I=float(i),J=float(j);
  if(kind==10)ALONG(shaft)
  else if(kind==11){ALONG(dunes)if(j%8==6){e.q=e.p;e.s=0.;e.w=.0026*THICK;}else if(i==${COLS - 1})e.b=0.;}
  else if(kind==12){ALONG(ribbon)if(i==${COLS - 1})e.b=0.;}
  else if(kind==16)ALONG(orb)
  else if(kind==18)ALONG(cable)
  else if(kind==19)e=passage(i,j);
  else if(kind==20)e=haze(i,j);
  else if(kind==21)e=chart(i,j);
  else if(kind==22)e=swarm(i,j);
  else if(kind==13){
    int n=i%32,d=i/32;float x=(float(n)-15.5)/16.,far=d==1?1.:0.,l=(J+.5)/R,h=level(d==1?-x*.8:x,far),up=(J+.5)/R*.66*LARGE*max(1.,L[4].y*2.);
    vec3 p=vec3(x*max(L[4].x,.5)*1.62*(1.+far*.55),d==2?-up*.95-.03:up,1.5-.35*x*x+far*.75);float half_=max(L[4].x,.5)*.075*(1.+far*.55),lit=smoothstep(0.,.02,h-l),top=bump((l-h)/.016);
    e.p=p-vec3(half_*.42,0,0);e.q=p+vec3(half_*.42,0,0);float a=.55*W(47.,L[3].z*.3),round_=smoothstep(.1,.9,.5+.5*W(73.,.68));for(int k=0;k<2;k++){vec3 z=k==0?e.p:e.q;
      // the wall of columns closes into a ring round the eye's middle, seen from above, and opens again
      float w=z.x/(max(L[4].x,.5)*1.62*(1.+far*.55))*PI*.985+LIFE*.12*round_,rr=(.62+.34*far)*LARGE;vec3 ring=vec3(sin(w)*rr,z.y*.8,1.75-cos(w)*rr);z=mix(z,ring,round_);z.xz=turn(z.xz-vec2(0,1.6),a)+vec2(0,1.6);z.y-=.17*LARGE*max(1.,L[4].y*2.);z.yz=turn(z.yz-vec2(0,1.6),-.22-.38*round_-.14*W(37.,.2))+vec2(0,1.6);if(k==0)e.p=z;else e.q=z;}
    e.w=.0052*THICK;e.t=l*.55+far*.3;e.b=(.03+lit*(.5+.55*l)+top*.7)*(d==0?1.:d==1?.34:.5*lit*(1.-l*1.25));if(d==2)e.b=max(e.b,0.);}
  else if(kind==14){
    float q=rnd(i,j),a=rnd(i+300,j)*TAU,r=.10+1.9*sqrt(rnd(i,j+90)),fast=rnd(i+50,j+7)<.25?2.:1.,z=fract(q-LOOP*fast)*5.,big=pow(rnd(i+9,j+31),9.),g=wave(z,4.5,.5);
    // points of light on their way past the eye: spread out, then in arms, then in a tube or a sheet; the way itself bends
    float arms=among(vec3(3,5,2),vec3(4,1,6),59.,.1,0.),group=smoothstep(.15,.9,.5+.5*W(59.,-.25)),tube=smoothstep(.3,.9,.5+.5*W(83.,.62)),flat_=smoothstep(.45,.95,.5+.5*W(101.,.45));a=mix(a,(floor(a/TAU*arms)+.5+.16*sin(a*7.))*TAU/arms,group*.93);r=mix(r,.62+.14*(rnd(i+7,j+3)-.5)+.12*sin(z*2.+LIFE*.6),tube);
    a+=LIFE*.14+z*(1.1*W(71.,L[3].x)*(.35+FULL)+.3*MID);
    vec2 way2=vec2(W(29.,0.),W(37.,.3))*(.02+.05*FULL);float tip=LIFE*.05;vec2 pp=vec2(cos(a)*r,sin(a)*r);pp.y*=mix(1.,.34,flat_);pp.y-=.08*flat_;pp=turn(pp,tip*flat_+.5*W(43.,.1));e.p=vec3(pp+way2*z*z,z+.1);float long_=(.02+.16*FULL+.30*BASS+.16*g)*fast;e.q=vec3(pp+way2*(z+long_)*(z+long_),z+.1+long_);e.w=(.0028+.009*big)*THICK;e.t=rnd(i+5,j+5)*.34+z*.10;e.b=smoothstep(5.,2.6,z)*smoothstep(0.,.25,z)*(.75+.8*big+.9*glint(i,j))+1.2*g*smoothstep(0.,.3,z);
    // a streak that the bass draws out spreads its light: with more light too, each blow would be a flash
    e.b*=1.-.6*smoothstep(.1,.6,BASS);}
  else if(kind==15){
    int g4=i/24,k=i%24,col=j+g4*48;float a=rnd(col,3),z=.62+2.9*fract(a*7.+float(g4)*.25),pitch=.074,x=(rnd(col,11)-.5)*2.*(L[4].x*z+.12),run=rnd(col,5)<.3?2.:1.,tall=2.*L[4].y*z+24.*pitch,y=(.5-fract(rnd(col,8)+LOOP*run))*tall,lead=float(k)/23.;
    vec3 p=vec3(x,y+(float(k)-11.5)*pitch,z);float yaw=.62*W(53.,L[3].x*.4)*(.35+FULL)+.2*MID*W(7.,0.);
    // the columns bend into a drum of signs, lie down as a floor, or hang as a rain with gaps in it
    float drum=smoothstep(.3,.95,.5+.5*W(89.,.55)),w=p.x*1.5+LIFE*.09;p=mix(p,vec3(sin(w)*.95,p.y*.9,1.7-cos(w)*.95),drum);p.xz=turn(p.xz-vec2(0,1.8),yaw)+vec2(0,1.8);p.yz=turn(p.yz-vec2(0,1.8),.75*smoothstep(.2,.95,W(67.,.6)))+vec2(0,1.8);p.xy=turn(p.xy,.35*W(97.,0.)*(.2+FULL));p.x+=.06*MID*sin(p.y*6.+LOOP*TAU*2.);e.p=e.q=p;float g=wave(length(p.xy),1.1,.14);
    e.w=.033*mix(1.,THICK,.5)*(1.+.25*BASS)*mix(.8,1.35,FULL)*(1.+(rnd(col,21)<.12?1.1*smoothstep(.2,.9,.5+.5*W(41.,.2)):0.));int pick=int(rnd(col*31+k,int(mod(floor(FLOW*(k<3?4.:.5)+rnd(col,k)*2.),k<3?64.:8.)))*64.);e.s=1.+float(pick);
    float tail=pow(1.-lead,1.7);e.t=.06+lead*.5+a*.12;e.b=smoothstep(rnd(col,33)-.12,rnd(col,33)+.12,mix(.42,1.2,FULL))*(tail*.85+(k==0?.9:0.)+.8*glint(i,j+int(mod(FLOW*2.,16.)))*(1.-lead)+1.1*g)*smoothstep(3.7,1.0,z)*smoothstep(.35,.62,z);}
  else if(kind==17){
    int arms=L[3].x<.5?4:3,m=j%arms,n=j/arms;float open=mix(.75,1.75,.5+.5*W(67.,.1)),bar=smoothstep(.35,.95,.5+.5*W(79.,.6))*(.82-.6*FULL),a0=rnd(i,n),r=.03+.62*pow(rnd(i+40,n),1.05),off=(a0+rnd(i+71,n+3)+rnd(i+17,n+9)-1.5)*(.95-.5*r),a=TAU*float(m)/float(arms)-log(r+.06)*(1.7+.9*L[3].y)*open+off*mix(.45,1.15,.5+.5*W(41.,.7))+LIFE*.16*(1.+.8*bump(r*3.)),g=wave(r,.6,.075);r=mix(r,.42+.16*(r-.3)+.05*sin(a*2.+LIFE*.4),bar);r*=LARGE*mix(.8,1.65,FULL*FULL)*(1.+.14*BASS);
    // the disc tips from flat to upright, its arms wind up and open, a ring comes out of it, and at the peak a wave stands in it
    float y=(rnd(i+3,n+60)-.5)*(.10+.12*FULL)*exp(-r*2.)+.10*FULL*sin(r*11.-LIFE*.9)*r+.12*W(53.,0.)*r*sin(a+LIFE*.2)+.16*g+.05*MID*sin(a*float(arms)+r*14.)*r;vec3 p=vec3(cos(a)*r,y,sin(a)*r)*1.05;p.yz=turn(p.yz,-.92+.44*W(73.,L[3].z*.25+.05));p.xy=turn(p.xy,(L[3].w-.5)*1.4+.9*W(89.,0.));p.xy+=vec2(.14*W(59.,.3)*L[4].x,.22*W(101.,.7)*L[4].y);p.z+=1.05;
    float big=pow(rnd(i+9,n+31),10.);e.p=e.q=p;e.w=(.0025+.0065*big)*THICK;e.t=r*.85+.05*a0;e.b=.48+.85*exp(-r*4.5)+.5*big+1.1*glint(i,n)+1.3*g;}
  return e;}
${FEEL(HAND)}
void element(out vec3 p,out vec3 q,out float wide,out vec3 col,out float sign){
  int i=ELEMENT%${COLS},j=ELEMENT/${COLS};float go=L[0].z,way=L[0].w,shown=there(j)*L[4].z;
  // the arms of the spiral are the same row again and again, so there it is the columns that go
  if(int(L[0].x)==17)shown=mix(there(i),there(j),smoothstep(0.,.8,go))*L[4].z;
  p=q=vec3(0);wide=0.;col=vec3(0);sign=0.;if(shown<=0.)return;E a=order(int(L[0].x),i,j);
  // high notes: some of the strokes flash up, in every scene. Not at home: there each stroke stands where another one was, and nobody may see it
  float spark=HIGH*step(.88,rnd(i*7+3,j*5+1))*(1.-min(1.,go*1.5))*smoothstep(0.,.05,LOOP)*smoothstep(1.,.95,LOOP);a.b+=spark*min(1.,a.b*3.)*1.5;a.w*=1.+.7*spark;
  if(go>0.){
    // each goes in its own time; the two ends of a stroke are neighbours, so a line stays a line on its way
    vec2 when;for(int k=0;k<2;k++){float x=(float(i+k))/C;when[k]=way<.33?float(j)/R:way<.66?abs(x-.5)*2.:.7*fract(float(j)*.618)+.3*abs(sin(x*PI));}
    vec2 k=smoothstep(0.,1.,go*1.75-.75*when);int kind=int(L[0].y);
    if(kind==0){float far=1.+go*go*(.4+1.8*rnd(6,j));a.p.xy*=far;a.q.xy*=far;a.b*=1.-go*go*go;}
    else{E b=state(kind,i,j);float s=a.s,m=(k.x+k.y)*.5,arc=sin(PI*k.x)*.55*(way-.4),arc2=sin(PI*k.y)*.55*(way-.4);a.p=mix(a.p,b.p,k.x);a.q=mix(a.q,b.q,k.y);a.p.xy=turn(a.p.xy,arc);a.q.xy=turn(a.q.xy,arc2);
      if(a.s>0.){a.w=mix(a.w,b.w,m);a.s=m<.985?s:b.s;}else{a.w=mix(a.w,b.w,m);a.s=m<.985?s:b.s;}a.t=mix(a.t,b.t,m);a.b=mix(a.b,b.b,m);}
  }
  p=a.p;q=a.q;wide=a.w*(1.+.8*max(0.,1.-L[2].y*2.));sign=a.s;float c=.5-.5*cos(TAU*(a.t+DRIFT*(1.-min(1.,go))));vec3 ink=mix(L[5].rgb,L[6].rgb,c);// more and thicker strokes lie over each other: each gives less, so the picture does not burn out
  float light=a.b*shown*(1.+(.5-L[2].y)*.8)*pow(THICK,-.45)*(1.+.6*max(0.,1.-L[6].w*2.));col=ink*min(light,1.15)+vec3(.55)*max(0.,light-1.15);
  feel(p,q,col);
}`;
/** The echo: the last picture comes back larger, turned, moved and weaker, and its light goes over to the other colour. */
export const ECHO = /* glsl */`
float between(float part){return 1.-L[10].w*(1.-abs(2.*part-1.));}
vec2 echo(vec2 p,float k){float a=-L[7].y*k,c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c)*pow(L[7].x,-k)-L[7].zw*k;}
vec3 fade(vec3 c,float k){float d=min(.62+.31*L[6].w,L[6].w*20.);vec3 to=mix(vec3(dot(c,vec3(.33))),L[6].rgb*dot(c,vec3(.42)),.8);return max(vec3(0),mix(c,to,.05*k)*pow(d,k)-.0025*k);}`;
/** The smoke. What stays of it from step to step is in the echo, so each step adds only a part. */
export const SMOKE = `${NAMES}${AIR}`;
/** The skins of the tunnel. */
export const SKIN = { rings: RINGS, sides: SIDES, layers: 2, place: `${NAMES}${PLACE}`, paint: `${NAMES}${PAINT}`, made: MADE, on: (n: Float32Array) => n[0] === KIND.passage && n[2] < 1 };
