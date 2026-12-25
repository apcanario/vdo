// The shader of the theme: ink on water, seen from above, in flat colours. What has happened to the water is a list of acts: a drop fell and pushed
// all that was there aside, a comb was drawn through it, an eddy turned it. Each of these has an exact way back, so a point of the picture asks,
// from the last act to the first, where it came from, until it knows in which ink it lies. No simulation, no grid; the area of an ink never changes.
export const ACTS = 34, HILLS = 4, HEAD = 6;
/** vec4: 6 for the picture, one for each hill, two for each act. */
export const SIZE = HEAD + HILLS + ACTS * 2;
/** 0: how many acts, how many hills; a wave from the middle: where, how high  1: the current: how strong, how fine, where in its round, a fine shiver
 *  2: lines of height: how many, where, wide inside of a hill and outside  3: lines on the water in place of hills: 1, or 2 with gaps, direction, place  4, 5: form, accent
 *  A hill: middle, 1 / its size, its colour. An act: x, y, a, kind; b, c, d, tone.
 *  kind 0, a drop: middle, radius; tone 0 clear water, 1 ink, 2 the other ink.  1, a comb: direction, place; how far apart its teeth are, how sharp (from 1.5 on; less than 0: with a cusp, as a pin leaves it), how far they are drawn, 1: every other tooth goes the other way
 *  2, an eddy: middle, radius of its ring; 0, how wide, how far it has turned */
/** `more`: other things that can lie on the water, a branch for each kind of `l.x` from 3 on (more.ts). */
export const SHADER = (more = '') => /* glsl */`
const float TAU=6.2831853;
float wide(float x){return length(vec2(dFdx(x),dFdy(x)))+1e-6;}
float cover(float s,float w,float m){w=max(w,min(.5,m*1.25));return clamp((mix(-m,1.+m,w)-s)/(2.*m)+.5,0.,1.);}
// One act, on the way back. Inside of a drop the way goes on as in a mirror, so an edge knows how steep it is. Squares in place of lengths: this runs for each act and each point.
void act(vec4 A,vec4 B,inout vec2 p,inout vec3 col,inout float left){
  if(A.w<.5){vec2 e=p-A.xy;float d=dot(e,e)+1e-7,r=A.z*A.z,q=1.-r/d,k=left*clamp(.5-(d-r)/(wide(d)*1.25),0.,1.);left-=k;col+=k*(B.w<.5?ground:B.w<1.5?L[4].rgb:L[5].rgb);p=A.xy+e*sqrt(sqrt(q*q+3e-5));}
  else if(A.w<1.5){float t=cos(TAU*.5*(dot(p,vec2(-A.y,A.x))-A.z)/B.x);p-=A.xy*B.z*(B.w>.5&&t<0.?-1.:1.)*pow(B.y<0.?1.-sqrt(max(0.,1.-t*t))+1e-4:abs(t)+1e-4,abs(B.y));}
  else{vec2 e=p-A.xy;float d=(length(e)-A.z)/B.y,w=-B.z/(1.+d*d),C=cos(w),S=sin(w);p=A.xy+vec2(e.x*C-e.y*S,e.x*S+e.y*C);}
}
float luck(float n){return fract(sin(n*12.9898)*43758.547);}
void main(){
  float px=min(res.x,res.y);vec2 p=(gl_FragCoord.xy-corner-res*.5)/px;vec4 a=L[0],c=L[1],b=L[2],l=L[3];
  float R=length(p),wave=(R-a.z)*7.;p-=p/max(R,.05)*a.w*exp(-wave*wave)*wave;p+=c.w*vec2(sin(p.y*41.+c.z*9.),sin(p.x*37.-c.z*8.));
  vec3 col=vec3(0);float left=1.;int n=int(a.x);
  ${Array.from({ length: ACTS }, (_, k) => ACTS - 1 - k).map(i => `if(n>${i})act(L[${HEAD + HILLS + i * 2}],L[${HEAD + HILLS + i * 2 + 1}],p,col,left);`).join('')}
  float s=c.x,f=c.y;if(s>0.){p+=s*vec2(sin(p.y*f+c.z),sin(p.x*f*1.13-c.z+1.7));s*=.56;f*=1.83;p+=s*vec2(sin(p.y*f-c.z+4.),sin(p.x*f+c.z*2.+.6));s*=.56;f*=1.83;p+=s*vec2(sin(p.y*f+c.z*2.+2.),sin(p.x*f-c.z+5.));}
  float ink=0.,hue=0.;
  ${more}if(l.x>.5){float x=dot(p,l.yz)+l.w,id=floor(x),m=wide(x)+1e-5,k=luck(id+.5);ink=cover(abs(fract(x)-.5)*2.,k>.62?b.w:b.z*(.5+k),m);hue=step(.8,luck(id+7.3));
    // some lines in a row stay away, so there is calm water between bundles
    float g=floor(id/9.);ink*=step(l.x-1.,.5)+step(.5,l.x-1.)*step(1.5+floor(luck(g+3.1)*3.),id-g*9.);}
  else if(a.y>.5){float v=1e-5,h=0.,u=1e-30;for(int i=0;i<${HILLS};i++){vec4 d=L[${HEAD}+i];vec2 e=(p-d.xy)*d.z;float q=1./max(dot(e,e),4e-3);q*=q;v+=q;q*=q*1e-4;q*=q;u+=q;h+=q*d.w;}
    float D=inversesqrt(sqrt(v)),in_=clamp(.5-(D-1.)/wide(D),0.,1.),x=D*b.x-b.y,m=wide(x)+1e-5,S=abs(fract(x)-.5)*2.;ink=mix(cover(S,b.w,m),cover(S,b.z,m),in_);hue=h/u;}
  vec3 base=mix(ground,sqrt(mix(L[4].rgb*L[4].rgb,L[5].rgb*L[5].rgb,clamp(hue,0.,1.))),ink);o=vec4(col+left*base,1);
}`;
