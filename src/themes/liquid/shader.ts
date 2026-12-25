// The shader of the theme: one field for the whole picture. Drops melt together in it, a current moves it, and its height is seen as a body, as
// bands or as lines. All scenes are this one field with other numbers (`field.ts`), so each can flow into each.
export const DROPS = 24;
/** vec4: 9 for the picture, one for each drop, and the colour of four drops in each of the last ones. */
export const SIZE = 9 + DROPS + DROPS / 4;
/** 0: how many drops, the surface of the pool below and of the one above, how thick the skin of a pool is  1: the current: how strong, how fine, where in its round, a fine shiver
 *  2: bands: how many, where, wide inside, wide outside  3: bands along a line: how much, its direction and place  4: soft edge, colour by depth, colour by band, gloss (more than 1: metal)
 *  5: a wave from the middle: where, how high; colour by height in the picture, colour that begins again at each band  6, 7, 8: the form, the accent, the light on it. The first number after 8: a fold goes from the ground to the accent and then to the form, or the other way */
export const SHADER = /* glsl */`
const float TAU=6.2831853;
vec3 blend(vec3 a,vec3 b,float t){return sqrt(mix(a*a,b*b,t));}
float cover(float s,float w,float m){return clamp((mix(-m,1.+m,w)-s)/(2.*m)+.5,0.,1.);}
void main(){
  float px=min(res.x,res.y);vec2 p=(gl_FragCoord.xy-corner-res*.5)/px,seat=p;vec4 a=L[0],c=L[1],b=L[2],l=L[3],k=L[4],r=L[5];
  float R=length(p),wave=(R-r.x)*7.;p-=p/max(R,.05)*r.y*exp(-wave*wave)*wave;
  float s=c.x,f=c.y;p+=s*vec2(sin(p.y*f+c.z),sin(p.x*f*1.13-c.z+1.7));s*=.56;f*=1.83;p+=s*vec2(sin(p.y*f-c.z+4.),sin(p.x*f+c.z*2.+.6));s*=.56;f*=1.83;p+=s*vec2(sin(p.y*f+c.z*2.+2.),sin(p.x*f-c.z+5.));
  p+=c.w*vec2(sin(p.y*41.+c.z*9.),sin(p.x*37.-c.z*8.));
  float v=1e-5,h=0.;vec2 g=vec2(0);int n=int(a.x);for(int i=0;i<n;i++){vec4 d=L[9+i];vec2 e=(p-d.xy)*d.zw;float o_=1./max(dot(e,e),4e-3),q=o_*o_;v+=q;g+=q*o_*e*d.zw*smoothstep(.02,.075,1./d.z)*step(0.,d.w);h+=q*L[${9 + DROPS}+i/4][i%4];}
  float y=max(1.+(p.y-a.y)/a.w,.25),z=max(1.+(a.z-p.y)/a.w,.25);float y4=1./(y*y*y*y),z4=1./(z*z*z*z);v+=y4+z4;g.y+=(y4/y-z4/z)/a.w;h/=v;
  float D=inversesqrt(sqrt(v)),wD=length(vec2(dFdx(D),dFdy(D))),in_=clamp(.5-(D-1.)/max(wD+k.x,1e-5),0.,1.);
  float B=mix(D*b.x,dot(p,l.yz)+l.w,l.x)-b.y,m=length(vec2(dFdx(B),dFdy(B)))+1e-5+min(k.x*2.,.06),S=abs(fract(B)-.5)*2.,body=mix(cover(S,b.w,m),cover(S,b.z,m),in_);
  // g/v is a quarter of the slope of D, as a share of D: with it the body gets a normal
  float deep=1.-min(D,1.),H=sqrt(max(1e-4,1.-min(D*D,1.))),f_=fract(B),t=h+k.y*deep+k.z*(.5+.5*sin(TAU*.5*B))+r.z*seat.y;
  if(k.w>0.){vec3 N=normalize(vec3(D*D*g/v/H*.15*in_,1.));float lit=dot(N,vec3(-.42,.62,.66));t+=k.w*max(0.,lit-.6)*.8+max(0.,k.w-1.)*(.5+.5*sin(N.y*5.5+N.x*2.5));
    vec3 col=blend(L[6].rgb,L[7].rgb,clamp(t,0.,1.))*(1.-min(k.w,1.)*.62*smoothstep(.62,-.1,lit));col=mix(col,L[8].rgb,min(k.w,1.)*smoothstep(.95,.985,lit)*in_);o=vec4(blend(ground,col,body),1);return;}
  vec3 col=blend(L[6].rgb,L[7].rgb,clamp(t,0.,1.));
  // cloth: each fold comes out of the ground, goes through one paint to the other, and ends with a hard edge
  if(r.w>0.){vec3 A=L[8].w>.5?L[7].rgb:L[6].rgb,Z=L[8].w>.5?L[6].rgb:L[7].rgb,q=f_<.45?blend(ground,A,smoothstep(0.,1.,f_/.45)):blend(A,Z,(f_-.45)/.55);q=blend(ground,q,clamp((1.-f_)/m,0.,1.));col=blend(col,blend(q,A,smoothstep(.3,.9,m)),r.w);}
  o=vec4(blend(ground,col,body),1);
}`;
