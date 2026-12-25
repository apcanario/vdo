// The shader of the theme: heavy flat slabs, one over the other. A slab is a plate in space, seen by an eye that looks along z from 0; how it
// stands comes ready in a table (`slab.ts` makes it), 24 numbers for each.
/** vec4 for the whole picture. 0: row of the table  1: the picture moved aside, turned, nearer  2, 3, 4: ground, ink, accent */
export const SIZE = 5;
/** The 24 numbers, 4 in a row here: middle, half a side | half the other side | round corners from the lower left on, in half short sides
 *  | the last corner, wall (1: no hole), open (1: the hole goes out to the right), colour | second colour, hatched so much, how wide, which way | slid; a circle in it: x, y, radius */
export const BODIES = /* glsl */`
out vec2 q;flat out vec2 side;flat out vec4 bend;flat out vec4 look;flat out vec4 lines;flat out vec3 disc;
vec4 n(int k){return texelFetch(T,ivec2(BODY*2+k%2,int(L[0].x)+k/2),0);}
void main(){
  vec4 a=n(0),b=n(1),c=n(2),d=n(3),e=n(4),f=n(5);vec3 at=a.xyz,u=vec3(a.w,b.xy),v=vec3(b.zw,c.x);side=vec2(length(u),length(v));
  gl_Position=vec4(2,2,2,1);q=vec2(0);bend=vec4(c.yzw,d.x);look=vec4(d.yzw,e.x);lines=vec4(e.yzw,f.x);disc=f.yzw;if(min(side.x,side.y)<1e-5)return;
  float px=min(res.x,res.y);vec2 w=CORNER,more=1.5*max(at.z,.2)/px/side;vec3 p=at+u*w.x*(1.+more.x)+v*w.y*(1.+more.y);q=w*side*(1.+more);
  vec4 g=L[1];p.xy=vec2(p.x*cos(g.z)-p.y*sin(g.z),p.x*sin(g.z)+p.y*cos(g.z))*g.w+g.xy*p.z;gl_Position=vec4(p.xy*px/res*2.,0,p.z);
}`;
export const SHADER = /* glsl */`
in vec2 q;flat in vec2 side;flat in vec4 bend;flat in vec4 look;flat in vec4 lines;flat in vec3 disc;
// a plate with round corners: a corner can be as round as the plate is wide
float turn(vec2 e,float r){e+=r;return e.x>0.&&e.y>0.?length(e)-r:-1e3;}
float plate(vec2 p,vec2 h,vec4 r){
  vec2 b=abs(p)-h;float d=max(b.x,b.y);if(r.x+r.y+r.z+r.w<=0.)return d;r=min(r,2.*min(h.x,h.y));
  return max(d,max(max(turn(-p-h,r.x),turn(vec2(p.x,-p.y)-h,r.y)),max(turn(p-h,r.z),turn(vec2(-p.x,p.y)-h,r.w))));
}
float wide(float x){return length(vec2(dFdx(x),dFdy(x)));}
void main(){
  float s=min(side.x,side.y),w=max(wide(q.x),wide(q.y));vec4 r=bend*s;float d=plate(q,side,r);
  if(look.x<.999){float t=look.x*s;vec2 h=side-t,at=q;h.x+=look.y*t;at.x-=look.y*t;if(min(h.x,h.y)>0.)d=max(d,-plate(at,h,max(r-t,0.)));}
  float m=clamp(.5-d/max(wide(d),w*.5),0.,1.)*clamp(2.*s/w,0.,1.),k=0.;
  if(lines.x>0.){float x=dot(q,vec2(cos(lines.z),sin(lines.z)))/lines.y+lines.w,f=max(wide(x),1e-5);k=mix(clamp((lines.x*.5-abs(fract(x)-.5))/f+.5,0.,1.)*clamp(lines.x/f,0.,1.),1.,smoothstep(.94,1.,lines.x));}
  if(disc.z>0.)k=max(k,clamp(.5-(length(q-disc.xy)-disc.z)/w,0.,1.));
  o=vec4(mix(L[2+int(look.z+.5)].rgb,L[2+int(look.w+.5)].rgb,k),m);
}`;
